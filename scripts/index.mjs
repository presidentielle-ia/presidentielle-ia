// Précalcule l'index de recherche (data/search-index.json) à partir du code
// compilé, pour éviter de le construire au démarrage du serveur.
// Usage : node scripts/index.mjs (après `node scripts/build.mjs && tsc`).
import { writeFile } from "node:fs/promises";

const { serializeIndex } = await import("../dist/core/search.js");
const json = JSON.stringify(serializeIndex());
await writeFile(new URL("../data/search-index.json", import.meta.url), json);
console.log(`index de recherche : ${(json.length / 1e6).toFixed(1)} Mo`);
