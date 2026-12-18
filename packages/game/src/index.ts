// Point d'entrée public de @dictum/game : les règles du jeu, sans aucune dépendance (ADR-0009).

export { normalizeWord } from "./normalize.ts";
export type { NormalizationFailure, NormalizationResult, NormalizedWord } from "./normalize.ts";
export { scoreGuess } from "./score.ts";
export type { LetterColor } from "./score.ts";
