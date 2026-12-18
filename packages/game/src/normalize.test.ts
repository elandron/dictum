import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normalizeWord } from "./normalize.ts";

/** Normalise un mot dont on sait qu'il est valide, et renvoie la forme obtenue. */
function normalized(input: string): string {
  const result = normalizeWord(input);
  if (!result.ok) throw new Error(`« ${input} » aurait dû être accepté (${result.reason})`);
  return result.word;
}

describe("normalizeWord", () => {
  describe("mots acceptés (règles du jeu, « Accents et lettres spéciales »)", () => {
    it.each([
      ["serbe", "SERBE"],
      ["Serbe", "SERBE"],
      ["SERBE", "SERBE"],
      ["créée", "CREEE"],
      ["élève", "ELEVE"],
      ["forêt", "FORET"],
      ["noël", "NOEL"],
      ["voilà", "VOILA"],
      ["château", "CHATEAU"],
      ["île", "ILE"],
      ["naïf", "NAIF"],
      ["hôtel", "HOTEL"],
      ["dû", "DU"],
      ["où", "OU"],
      ["capharnaüm", "CAPHARNAUM"],
      ["ÉTÉ", "ETE"],
      ["garçon", "GARCON"],
      ["Ÿ", "Y"],
    ])("« %s » devient %s", (input, expected) => {
      expect(normalized(input)).toBe(expected);
    });

    it("compte Œ pour deux lettres : « œufs » se joue en 5 lettres", () => {
      expect(normalized("œufs")).toBe("OEUFS");
      expect(normalized("œufs")).toHaveLength(5);
    });

    it.each([
      ["Œuvre", "OEUVRE"],
      ["cœur", "COEUR"],
      ["cæcum", "CAECUM"],
      ["Ægée", "AEGEE"],
    ])("développe les ligatures : « %s » devient %s", (input, expected) => {
      expect(normalized(input)).toBe(expected);
    });

    it("ramène toute lettre latine accentuée à sa lettre de base", () => {
      expect(normalized("cañon")).toBe("CANON");
    });

    it("accepte les accents écrits sous forme décomposée (lettre suivie d'un accent combinant)", () => {
      expect(normalized("e\u0301te\u0301")).toBe("ETE");
    });
  });

  describe("mots refusés", () => {
    it("refuse le mot vide", () => {
      expect(normalizeWord("")).toEqual({ ok: false, reason: "empty" });
    });

    it("considère comme vide un mot fait uniquement d'accents combinants, sans lettre", () => {
      expect(normalizeWord("\u0301\u0308")).toEqual({ ok: false, reason: "empty" });
    });

    it.each([
      ["porte-monnaie", "-"],
      ["aujourd'hui", "'"],
      ["aujourd’hui", "’"],
      ["pomme de terre", " "],
      [" serbe", " "],
      ["serbe1", "1"],
      ["straße", "ß"],
      ["ﬁn", "ﬁ"],
      ["ελιά", "ε"],
    ])("refuse « %s » à cause du caractère « %s »", (input, character) => {
      expect(normalizeWord(input)).toEqual({ ok: false, reason: "invalid-character", character });
    });
  });

  describe("propriétés", () => {
    // Alphabets de génération : chaque élément est un seul point de code, d'où Array.from.
    const asciiLetter = fc.constantFrom(
      ...Array.from("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"),
    );
    const accentedLetter = fc.constantFrom(...Array.from("àâäéèêëîïôöùûüÿçÀÂÄÉÈÊËÎÏÔÖÙÛÜŸÇ"));
    const ligature = fc.constantFrom(...Array.from("œŒæÆ"));
    const separator = fc.constantFrom("-", "'", "’", " ");
    const frenchWord = fc.string({
      unit: fc.oneof(asciiLetter, accentedLetter, ligature),
      minLength: 1,
      maxLength: 15,
    });

    it("un mot accepté ne contient que des lettres de A à Z", async () => {
      await fc.assert(
        fc.property(fc.string(), (input) => {
          const result = normalizeWord(input);
          return !result.ok || /^[A-Z]+$/.test(result.word);
        }),
      );
    });

    it("est idempotente : normaliser un mot normalisé ne le change pas", async () => {
      await fc.assert(
        fc.property(frenchWord, (input) => {
          const once = normalized(input);
          return normalized(once) === once;
        }),
      );
    });

    it("se contente de mettre en majuscules un mot sans accent", async () => {
      await fc.assert(
        fc.property(fc.string({ unit: asciiLetter, minLength: 1 }), (input) => {
          return normalized(input) === input.toUpperCase();
        }),
      );
    });

    it("conserve la longueur, sauf pour les ligatures qui comptent deux lettres", async () => {
      await fc.assert(
        fc.property(frenchWord, (input) => {
          const ligatures = Array.from(input).filter((character) =>
            "œŒæÆ".includes(character),
          ).length;
          return normalized(input).length === input.length + ligatures;
        }),
      );
    });

    it("refuse tout mot composé (trait d'union, apostrophe ou espace)", async () => {
      await fc.assert(
        fc.property(frenchWord, separator, frenchWord, (start, separatorCharacter, end) => {
          const result = normalizeWord(start + separatorCharacter + end);
          return !result.ok && result.reason === "invalid-character";
        }),
      );
    });
  });
});
