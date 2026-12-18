import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normalizeWord, type NormalizedWord } from "./normalize.ts";
import { scoreGuess, type LetterColor } from "./score.ts";

/** Normalise un mot de test, dont on sait qu'il est valide. */
function word(input: string): NormalizedWord {
  const result = normalizeWord(input);
  if (!result.ok) throw new Error(`mot de test invalide : « ${input} »`);
  return result.word;
}

/** Abréviations pour écrire les résultats attendus lisiblement : V (vert), J (jaune), G (gris). */
function colors(code: string): LetterColor[] {
  const byCode: Record<string, LetterColor> = { V: "correct", J: "present", G: "absent" };
  return Array.from(code).map((character) => {
    const color = byCode[character];
    if (color === undefined) throw new Error(`code de couleur inconnu : « ${character} »`);
    return color;
  });
}

describe("scoreGuess", () => {
  describe("exemples", () => {
    it("reproduit l'exemple des règles du jeu : CREEE pour SERBE", () => {
      expect(scoreGuess(word("CREEE"), word("SERBE"))).toEqual(colors("GJJGV"));
    });

    it.each([
      ["SERBE", "SERBE", "VVVVV", "mot trouvé : tout est vert"],
      ["PORTE", "BLAIS", "GGGGG", "aucune lettre commune : tout est gris"],
      ["ERBES", "SERBE", "JJJJJ", "mêmes lettres, toutes mal placées : tout est jaune"],
      ["SPEED", "ABIDE", "GGJGJ", "un seul E dans le mot du jour : le second E est gris"],
      [
        "EERIE",
        "SERBE",
        "GVVGV",
        "les deux E du mot du jour sont déjà verts : le premier E est gris",
      ],
      [
        "TERRE",
        "ARBRE",
        "GGJVV",
        "R vert en 4e position : le R de la 3e position prend le R restant",
      ],
      ["ARRET", "TERRE", "GJVJJ", "deux R dans chaque mot : un vert et un jaune"],
      ["ABACA", "BACAB", "JJJJG", "trois A pour un seul : seul le premier A mal placé est jaune"],
      [
        "TOMATES",
        "MOTTEUX",
        "JVJGJJG",
        "7 lettres : les deux T sont jaunes, le E trouve le E disponible",
      ],
      ["ANTICONSTITUTIONNEL", "ANTICONSTITUTIONNEL", "VVVVVVVVVVVVVVVVVVV", "longueur quelconque"],
    ])("%s pour %s donne %s (%s)", (guess, answer, expected) => {
      expect(scoreGuess(word(guess), word(answer))).toEqual(colors(expected));
    });
  });

  it("refuse deux mots de longueurs différentes", () => {
    expect(() => scoreGuess(word("SERBE"), word("SERBES"))).toThrow(RangeError);
  });

  describe("propriétés", () => {
    // Un alphabet de 4 lettres rend les lettres en double fréquentes : c'est là que l'algorithme
    // peut se tromper. Les deux mots d'un cas ont la même longueur, entre 5 et 10 lettres.
    const letter = fc.constantFrom("A", "B", "C", "D");
    const sameLengthWords = fc
      .integer({ min: 5, max: 10 })
      .chain((length) =>
        fc.tuple(
          fc.string({ unit: letter, minLength: length, maxLength: length }),
          fc.string({ unit: letter, minLength: length, maxLength: length }),
        ),
      )
      .map(([guess, answer]) => ({ guess: word(guess), answer: word(answer) }));

    function count<T>(items: readonly T[], predicate: (item: T, index: number) => boolean): number {
      return items.filter(predicate).length;
    }

    it("donne une couleur par lettre", async () => {
      await fc.assert(
        fc.property(sameLengthWords, ({ guess, answer }) => {
          return scoreGuess(guess, answer).length === guess.length;
        }),
      );
    });

    it("vert si et seulement si la lettre est à la même position dans les deux mots", async () => {
      await fc.assert(
        fc.property(sameLengthWords, ({ guess, answer }) => {
          const result = scoreGuess(guess, answer);
          return result.every(
            (color, index) => (color === "correct") === (guess[index] === answer[index]),
          );
        }),
      );
    });

    it("pour chaque lettre : vertes + jaunes = minimum de ses occurrences dans les deux mots", async () => {
      await fc.assert(
        fc.property(sameLengthWords, ({ guess, answer }) => {
          const result = scoreGuess(guess, answer);
          const guessLetters = Array.from(guess);
          const answerLetters = Array.from(answer);
          return Array.from(new Set(guessLetters)).every((current) => {
            const signalled = count(
              result,
              (color, index) => color !== "absent" && guessLetters[index] === current,
            );
            const inGuess = count(guessLetters, (character) => character === current);
            const inAnswer = count(answerLetters, (character) => character === current);
            return signalled === Math.min(inGuess, inAnswer);
          });
        }),
      );
    });

    it("pour une même lettre mal placée, les jaunes précèdent toujours les gris", async () => {
      await fc.assert(
        fc.property(sameLengthWords, ({ guess, answer }) => {
          const result = scoreGuess(guess, answer);
          const guessLetters = Array.from(guess);
          return guessLetters.every((current, index) => {
            if (result[index] !== "absent") return true;
            // Après une case grise, aucune case jaune de la même lettre ne doit suivre.
            return result.every(
              (color, later) =>
                later <= index || guessLetters[later] !== current || color !== "present",
            );
          });
        }),
      );
    });

    it("tout est vert si et seulement si le mot proposé est le mot du jour", async () => {
      await fc.assert(
        fc.property(sameLengthWords, ({ guess, answer }) => {
          const allCorrect = scoreGuess(guess, answer).every((color) => color === "correct");
          return allCorrect === (guess === answer);
        }),
      );
    });

    it("une lettre absente du mot du jour est toujours grise", async () => {
      await fc.assert(
        fc.property(sameLengthWords, ({ guess, answer }) => {
          const result = scoreGuess(guess, answer);
          return Array.from(guess).every(
            (character, index) => answer.includes(character) || result[index] === "absent",
          );
        }),
      );
    });
  });
});
