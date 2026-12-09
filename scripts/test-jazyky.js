"use strict";
/**
 * Test serverové vícejazyčnosti (functions/_lib/jazyky.js) bez sítě a bez D1:
 * falešné env.DB vrací překlad. Hlídá hlavně to, že BEZ proměnné KVIZ_JAZYKY je
 * všechno česky a výběr otázek se nezužuje — tedy že produkce se nezmění.
 * Spuštění: npm run test:jazyky
 */
(async () => {
  const { zapnute, jazykPozadavku, preloz, podminkaPrekladu } = await import("../functions/_lib/jazyky.js");
  let ok = 0, chyb = 0;
  const t = (podminka, popis) => { if (podminka) ok++; else { chyb++; console.log("CHYBA: " + popis); } };
  const req = q => new Request("https://x.test/api/kviz/k1/q/0" + q);

  // Bez proměnné = jen čeština, výběr bez podmínky.
  t(JSON.stringify(zapnute({})) === '["cs"]', "bez KVIZ_JAZYKY je zapnutá jen čeština");
  t(podminkaPrekladu({}) === "", "bez KVIZ_JAZYKY se výběr otázek nezužuje");
  t(jazykPozadavku(req("?lang=de"), {}) === "cs", "nezapnutý jazyk z ?lang= se nepoužije");

  const env = { KVIZ_JAZYKY: "de,en,xx,cs,de" };
  t(JSON.stringify(zapnute(env)) === '["cs","de","en"]', "neznámé a duplicitní jazyky vypadnou, čeština první");
  t(jazykPozadavku(req("?lang=en"), env) === "en", "zapnutý jazyk z ?lang= se použije");
  t(jazykPozadavku(req("?lang=xx"), env) === "cs", "neznámý jazyk = čeština");
  t(jazykPozadavku(req(""), env) === "cs", "bez ?lang= čeština");
  const pod = podminkaPrekladu(env);
  t(/lang IN \('de','en'\)/.test(pod) && /COUNT\(DISTINCT lang\) = 2/.test(pod), "výběr chce překlad do VŠECH zapnutých cizích jazyků");

  const radek = { question: "Otázka?", answer: "Ano", distractors: '["a","b","c"]', about: "něčem" };
  const db = { prepare: () => ({ bind: (id, lang) => ({ first: async () =>
    id === "q1" && lang === "en" ? { question: "Question?", answer: "Yes", distractors: '["x","y","z"]', about: null, explanation: "E" } : null }) }) };
  const p = await preloz({ DB: db }, radek, "q1", "en");
  t(p.question === "Question?" && p.answer === "Yes" && p.distractors === '["x","y","z"]', "překlad přepíše texty");
  t(p.about === "něčem", "chybějící pole v překladu zůstane česky");
  t(!("explanation" in p), "pole, které řádek neměl, se nepřidá");
  t((await preloz({ DB: db }, radek, "q2", "en")) === radek, "bez překladu vrátí český řádek");
  t((await preloz({ DB: db }, radek, "q1", "cs")) === radek, "čeština do DB vůbec nesahá");

  console.log(`test:jazyky ${ok} OK, ${chyb} chyb`);
  process.exit(chyb ? 1 : 0);
})();
