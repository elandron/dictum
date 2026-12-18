// Vérifie les règles de dépendance entre packages définies par l'ADR-0009 :
// @dictum/game ne dépend d'aucun package ni d'aucun module de Node.js.
// Exécuté par `pnpm check:boundaries`, en local comme dans la CI.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const GAME_DIR = "packages/game";
const DEPENDENCY_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies"];
const IMPORT_PATTERN =
  /(?:import|export)\s[^"']*?from\s*["']([^"']+)["']|import\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

const errors = [];

// 1. Aucune dépendance déclarée
const manifest = JSON.parse(readFileSync(join(GAME_DIR, "package.json"), "utf8"));
for (const field of DEPENDENCY_FIELDS) {
  const declared = Object.keys(manifest[field] ?? {});
  if (declared.length > 0) {
    errors.push(
      `${GAME_DIR}/package.json : « ${field} » doit rester vide (trouvé : ${declared.join(", ")})`,
    );
  }
}

// 2. Uniquement des imports relatifs dans le code source
//    (les fichiers de test, qui ne font pas partie du package livré, peuvent importer leurs outils)
function listSourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(path);
    return path.endsWith(".ts") && !path.endsWith(".test.ts") ? [path] : [];
  });
}

for (const file of listSourceFiles(join(GAME_DIR, "src"))) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(IMPORT_PATTERN)) {
    const specifier = match[1] ?? match[2] ?? match[3];
    if (specifier !== undefined && !specifier.startsWith(".")) {
      errors.push(
        `${file} : import interdit de « ${specifier} » (seuls les imports relatifs sont permis)`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error("Règles de dépendance non respectées (ADR-0009) :");
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log("Règles de dépendance respectées (ADR-0009).");
}
