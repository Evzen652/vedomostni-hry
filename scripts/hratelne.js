"use strict";
/**
 * Která otázka smí do hry. JEDINÉ místo, kde to pravidlo žije — sdílí ho index počtů,
 * build pro web i synchronizace databáze, ať se nikdy nerozejdou.
 *
 * Otázka BEZ ILUSTRACE se nehraje nikde (rozhodl hráč 2026-10-13: „tyhle otázky jsem
 * nechtěl zařadit… až budou mít ilustraci“). Appka je celá malovaná a otázka bez obrázku
 * padá na razítko země. Pravidlo je po otázkách, ne po kampani: jakmile `img/{id}.jpg`
 * vznikne, otázka se po `npm run build-index` sama zařadí.
 */
const fs = require("fs");
const path = require("path");

const KOREN = path.resolve(__dirname, "..");

function maIlustraci(q) {
  return !!q && typeof q.id === "string" && fs.existsSync(path.join(KOREN, "img", q.id + ".jpg"));
}

/** Smí do OFFLINE hry (a tedy do veřejných dat): ne serverová a s ilustrací. */
function hratelnaOffline(q) {
  return q.online_only !== true && !jeVyber(q) && maIlustraci(q);
}

/**
 * Výběr z více možností (2026-12-15): `type: "vyber"`, správné možnosti v `answer` oddělené
 * „ · “, špatné v `distractors`. Umí ho jen denní desítka (server), offline hra ne.
 */
function jeVyber(q) { return !!q && q.type === "vyber"; }
/** Smí do databáze: běžná otázka se třemi distraktory, nebo výběr z více možností. */
function maMoznosti(q) {
  return Array.isArray(q.distractors) && (jeVyber(q) ? q.distractors.length > 3 : q.distractors.length === 3);
}

module.exports = { maIlustraci, hratelnaOffline, jeVyber, maMoznosti };
