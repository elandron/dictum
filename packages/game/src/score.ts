/**
 * Coloration d'un essai, selon la section « Règle de coloration » des règles du jeu.
 *
 * @module
 */

import type { NormalizedWord } from "./normalize.ts";

/**
 * Couleur d'une lettre après un essai. Les valeurs sont celles du protocole client–serveur.
 *
 * - `correct` (vert) : la lettre est dans le mot du jour, à cette position ;
 * - `present` (jaune) : la lettre est dans le mot du jour, mais à une autre position ;
 * - `absent` (gris) : la lettre n'est pas dans le mot du jour, ou toutes ses occurrences
 *   sont déjà signalées par d'autres cases.
 */
export type LetterColor = "correct" | "present" | "absent";

/**
 * Calcule la couleur de chaque lettre d'un essai.
 *
 * L'algorithme suit les règles du jeu, en deux passes :
 * 1. chaque lettre bien placée est colorée en vert. Pour chaque lettre, on compte les
 *    occurrences du mot du jour qui ne sont pas trouvées en vert : ce sont celles qui
 *    restent à signaler ;
 * 2. de gauche à droite, chaque lettre qui n'est pas verte est colorée en jaune s'il reste
 *    une occurrence non signalée de cette lettre (on en retire alors une), et en gris sinon.
 *
 * Pour une lettre donnée, le nombre de cases vertes et jaunes ne dépasse donc jamais son
 * nombre d'occurrences dans le mot du jour, et les jaunes précèdent toujours les gris.
 *
 * Les couleurs ne sont jamais stockées : elles sont recalculées par cette fonction à partir
 * de l'essai et du mot du jour (voir le modèle de données).
 *
 * @param guess - Le mot proposé par le joueur.
 * @param answer - Le mot du jour.
 * @returns Une couleur par lettre de l'essai, dans l'ordre.
 * @throws {RangeError} Si les deux mots n'ont pas la même longueur. La validation d'un essai
 *   (longueur, dictionnaire) doit avoir lieu avant la coloration.
 *
 * @example
 * // Exemple des règles du jeu : CREEE pour SERBE
 * scoreGuess(word("CREEE"), word("SERBE"));
 * // ["absent", "present", "present", "absent", "correct"]
 */
export function scoreGuess(guess: NormalizedWord, answer: NormalizedWord): LetterColor[] {
  if (guess.length !== answer.length) {
    throw new RangeError(
      `L'essai (${String(guess.length)} lettres) et le mot du jour (${String(answer.length)} lettres) doivent avoir la même longueur`,
    );
  }

  const guessLetters = Array.from(guess);
  const answerLetters = Array.from(answer);
  const colors: LetterColor[] = guessLetters.map(() => "absent");
  const remaining = new Map<string, number>();

  // Passe 1 : lettres bien placées, et inventaire des occurrences restant à signaler.
  // Le parcours se fait sur le mot du jour : la lettre attendue est ainsi toujours définie.
  answerLetters.forEach((expected, index) => {
    if (guessLetters[index] === expected) {
      colors[index] = "correct";
    } else {
      remaining.set(expected, (remaining.get(expected) ?? 0) + 1);
    }
  });

  // Passe 2 : lettres mal placées, de gauche à droite, dans la limite des occurrences restantes
  guessLetters.forEach((letter, index) => {
    if (colors[index] === "correct") return;
    const available = remaining.get(letter) ?? 0;
    if (available > 0) {
      colors[index] = "present";
      remaining.set(letter, available - 1);
    }
  });

  return colors;
}
