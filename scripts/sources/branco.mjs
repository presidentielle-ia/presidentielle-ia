// Source « branco » : programme « La Voie » de Juan Branco (Les Ruches),
// page officielle ruches.org/le-projet (HTML) → data/branco.json.
// Structure de la page : <section id="sec-…"> (chapitre, surtitre « ( LES NORMES · 02 / 08 ) »,
// titre h2, paragraphe d'introduction, notes), groupes id="g-…" (titre h3 ou phrase
// d'introduction), mesures id="m-…". Chaque mesure pointe vers son ancre sur le site.
import { parse } from "node-html-parser";
import { dataExists, fetcher, flags, plain, save } from "./common.mjs";

const ID = "branco";
const BASE = "https://ruches.org/le-projet";
if (flags.ifMissing && dataExists(ID)) process.exit(0);
const get = fetcher(ID);

const root = parse(await get(BASE));
const sections = root.querySelectorAll("section[id^=sec-]");
if (!sections.length) throw new Error("branco : aucune section trouvée (structure de la page modifiée ?)");

// Les parties suivent le surtitre de chaque section : LE CADRE, LES NORMES, RÉFORME.
const PARTS = [
  { id: "p1", number: 1, title: "Le cadre", match: /LE CADRE/ },
  { id: "p2", number: 2, title: "Les normes", match: /LES NORMES/ },
  { id: "p3", number: 3, title: "Les réformes", match: /RÉFORME/ },
];
const parts = PARTS.map(({ match, ...p }) => ({ ...p, url: BASE, intro: [], chapters: [], match }));

for (const sec of sections) {
  const kicker = plain(sec.childNodes.find((c) => c.tagName === "DIV" && !c.id)?.text);
  const part = parts.find((p) => p.match.test(kicker));
  if (!part) throw new Error(`branco : partie inconnue pour ${sec.id} (« ${kicker} »)`);
  const title = plain(sec.querySelector("h2")?.text);
  const cNum = part.chapters.length + 1;
  const cId = `${part.id}c${cNum}`;
  const url = `${BASE}#${sec.id}`;
  const intro = [];
  const groups = [];
  for (const c of sec.childNodes) {
    if (!c.tagName || c.tagName === "H2") continue;
    if (c.id?.startsWith("g-")) groups.push(c);
    else if (c.tagName === "P") intro.push(plain(c.text));
    // Notes de bas de chapitre (« Note 1 — … Note 2 — … »)
    else if (c.tagName === "DIV" && !c.id && /^Note \d/.test(plain(c.text)))
      intro.push(...plain(c.text).split(/(?=Note \d+ —)/).map((s) => s.trim()).filter(Boolean));
  }
  const chapter = { id: cId, number: cNum, title, url, intro, sections: [] };
  for (const [g, grp] of groups.entries()) {
    const sId = `${cId}s${g + 1}`;
    const lead = grp.childNodes.find((c) => c.tagName === "P");
    const measures = grp.querySelectorAll("[id^=m-]").map((m, k) => {
      // Texte = contenu de la mesure, sans le losange décoratif (aria-hidden)
      // ni les liens « questions » ajoutés sous certaines mesures (« … ? → »).
      m.querySelectorAll("[aria-hidden=true], a").forEach((n) => n.remove());
      const text = plain(m.text);
      if (!text) throw new Error(`branco : mesure vide ${m.id}`);
      return { id: `${sId}m${k + 1}`, key: false, text, url: `${BASE}#${m.id}` };
    });
    chapter.sections.push({
      id: sId,
      title: plain(grp.querySelector("h3")?.text) || title,
      url: `${BASE}#${grp.id}`,
      intro: lead ? [plain(lead.text)] : [],
      measures,
    });
  }
  part.chapters.push(chapter);
}

// Date de publication : horodatage (ms) du PDF officiel lié depuis la page, ex. /projet-1784217879253.pdf.
const stamp = root.querySelectorAll("a[href$=.pdf]").map((a) => a.getAttribute("href").match(/projet-(\d{13})\.pdf$/)?.[1]).find(Boolean);

await save(
  ID,
  {
    title: "La Voie — le projet des Ruches pour 2027",
    publishedAt: stamp ? new Date(+stamp).toISOString().slice(0, 10) : null,
    source: BASE,
    retrievedAt: new Date().toISOString().slice(0, 10),
    parts: parts.map(({ match, ...p }) => p),
  },
  { minMeasures: 500 },
);
