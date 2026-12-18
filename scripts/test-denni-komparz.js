// Komparz denní desítky (functions/_lib/denni-komparz.js) bez serveru a databáze.
// Spuštění: npm run test:komparz-denni
let ok = 0, chyb = 0;
const kontrola = (podminka, popis, detail) => {
  if (podminka) ok++; else { chyb++; console.log("  CHYBA  " + popis + (detail ? " (" + detail + ")" : "")); }
};

(async () => {
  const { komparzDne, smichej, CIL } = await import("../functions/_lib/denni-komparz.js");
  const { zacatekDne, konecDne } = await import("../functions/_lib/denni.js");
  const KONEC = d => konecDne(d) + 3600000;
  const clovek = (nick, score, soutez = 1) => ({ hrac: "u-" + nick, nick, score, spravne: Math.floor(score / 150), cas_ms: 120000, soutez });

  // 1) Prázdný den po půlnoci: aspoň CIL falešných, různé přezdívky.
  let nejmene = Infinity;
  for (let d = 1; d <= 28; d++) {
    const den = "2027-02-" + String(d).padStart(2, "0");
    const k = komparzDne(den, [], 0, KONEC(den));
    nejmene = Math.min(nejmene, k.length);
    kontrola(new Set(k.map(r => r.nick)).size === k.length, "falešný hráč je v jednom dni dvakrát", den);
    kontrola(k.every(r => r.score > 0 && r.spravne >= 0 && r.spravne <= 10 && r.soutez === 1), "falešný hráč má nesmyslný výsledek", den);
  }
  kontrola(nejmene >= CIL, "falešných je v prázdném dni míň než " + CIL, nejmene);

  // 2) Vítěz je vždycky člověk: všichni falešní jsou pod nejlepším skutečným hráčem s přezdívkou,
  //    i když hrál špatně, a neshlukují se těsně pod ním.
  for (const best of [1900, 900, 276, 120]) {
    for (let d = 1; d <= 20; d++) {
      const den = "2027-03-" + String(d).padStart(2, "0");
      const lidi = [clovek("Alenka", best), clovek("Host", best + 500, 0), clovek("Bob", Math.floor(best / 2))];
      const k = komparzDne(den, lidi, 0, KONEC(den));
      const nad = k.filter(r => r.score >= best);
      kontrola(!nad.length, "falešný hráč má víc bodů než nejlepší člověk s přezdívkou", den + " " + best + " / " + (nad[0] && nad[0].score));
      const tesne = k.filter(r => r.score >= best * 0.95).length;
      kontrola(tesne <= 3, "falešní se shlukují těsně pod vedoucím", den + " " + tesne);
      const p = smichej(lidi.filter(r => r.soutez), k);
      kontrola(p[0].nick === "Alenka" && p[0].misto === 1, "v pořadí vede falešný hráč", p[0].nick);
    }
  }

  // 3) Přibývají během dne a nemizí: ráno jich je míň, večer víc, a kdo už byl vidět, zůstane.
  {
    const den = "2027-04-10", z = zacatekDne(den);
    const rano = komparzDne(den, [], 0, z + 9 * 3600000), vecer = komparzDne(den, [], 0, z + 22 * 3600000);
    kontrola(rano.length < vecer.length && rano.length > 0, "falešní nepřibývají během dne", rano.length + " → " + vecer.length);
    kontrola(rano.every(r => vecer.some(v => v.nick === r.nick)), "falešný hráč během dne zmizel");
    const noc = komparzDne(den, [], 0, z + 60000).length;
    kontrola(noc === CIL, "minutu po půlnoci není v pořadí přesně " + CIL + " hráčů", noc);
    kontrola(!/Zatím tu není nikdo/.test(require("fs").readFileSync(require("path").join(__dirname, "..", "kviz.js"), "utf8")), "prázdné pořadí zase říká, že tu nikdo není");
  }

  // 4) Stejné vstupy = stejné pořadí (obnovení stránky nic nezmění).
  {
    const den = "2027-04-11", lidi = [clovek("Alenka", 1500)];
    const a = JSON.stringify(komparzDne(den, lidi, 0, KONEC(den))), b = JSON.stringify(komparzDne(den, lidi, 0, KONEC(den)));
    kontrola(a === b, "komparz není deterministický");
  }

  // 5) V pořadí je vždy aspoň CIL hráčů (hráč 18. 12.), ať včera i dnes hrálo kolik chce lidí.
  {
    const den = "2027-04-12";
    const z = zacatekDne(den);
    for (const vcera of [0, 1, 10, 26, 27, 60]) for (const dnes of [0, 1, 5, 26, 27, 40]) for (const t of [z, z + 8 * 3600000, KONEC(den)]) {
      const lidi = Array.from({ length: dnes }, (_, i) => clovek("Clovek" + i, 800 + i));
      const celkem = dnes + komparzDne(den, lidi, vcera, t).length;
      kontrola(celkem >= CIL, "v pořadí je míň než " + CIL + " hráčů", vcera + "/" + dnes + " → " + celkem);
    }
    kontrola(komparzDne(den, Array.from({ length: 40 }, (_, i) => clovek("C" + i, 900)), 40, KONEC(den)).length === 0, "komparz zůstal, i když hraje 40 lidí");
  }

  // 6) Přezdívka skutečného hráče se mezi falešnými neobjeví.
  {
    const den = "2027-04-13", vsichni = komparzDne(den, [], 0, KONEC(den));
    const jmeno = vsichni[0].nick;
    const k = komparzDne(den, [clovek(jmeno.toUpperCase(), 1500)], 0, KONEC(den));
    kontrola(!k.some(r => r.nick === jmeno), "falešný hráč má stejnou přezdívku jako skutečný", jmeno);
  }

  // 7) Vítěze dne, týdne a příspěvky na sítě komparz nevidí (čtou databázi bez něj).
  {
    const fs = require("fs"), path = require("path"), src = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    const denni = src("functions/_lib/denni.js"), fb = src("functions/_lib/fb-vitez.js"), index = src("functions/api/denni/index.js");
    kontrola(!/komparz/i.test(denni.slice(denni.indexOf("export async function vitezDne"))) && !/denni-komparz/.test(fb) && /vceraSKomparzem\([^;]*vitezDne\(/.test(index),
      "vítěz dne, minulý týden nebo příspěvek na sítě počítá i s komparzem");
    const vys = src("functions/api/denni/[den]/vysledek.js");
    kontrola(/smichej\(await poradiDne/.test(vys) && /tydenSKomparzem\(/.test(vys) && /\.\.\.komparz\]/.test(vys),
      "výsledek dne nepřimíchává komparz do pořadí, týdne nebo srovnání");
  }

  console.log("\n" + (chyb ? "NEPROŠLO: " + chyb + " chyb, " + ok + " v pořádku" : "VŠE V POŘÁDKU: " + ok + " kontrol"));
  process.exit(chyb ? 1 : 0);
})();
