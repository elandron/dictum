/**
 * Normalisation des mots, selon la section « Accents et lettres spéciales » des règles du jeu.
 *
 * Les mots sont comparés sans accents ni lettres spéciales : seules comptent les 26 lettres
 * de A à Z, en majuscules. Les accents sont retirés (É → E, Ç → C…) et les ligatures comptent
 * pour deux lettres (Œ → OE, Æ → AE). Tout autre caractère (trait d'union, apostrophe,
 * espace, chiffre, lettre étrangère à l'alphabet latin…) rend le mot invalide : c'est ce qui
 * exclut les mots composés du jeu.
 *
 * @module
 */

declare const normalizedWordBrand: unique symbol;

/**
 * Un mot normalisé : uniquement des lettres de A à Z, en majuscules, au moins une lettre.
 *
 * Ce type ne peut être obtenu que par {@link normalizeWord}. Les fonctions qui attendent
 * un mot normalisé refusent ainsi, dès la compilation, une chaîne qui ne l'a pas été.
 */
export type NormalizedWord = string & { readonly [normalizedWordBrand]: true };

/** Raison pour laquelle un mot ne peut pas être normalisé. */
export type NormalizationFailure =
  /** Le mot ne contient aucune lettre. */
  | { readonly ok: false; readonly reason: "empty" }
  /** Le mot contient un caractère qui n'est ni une lettre latine ni une ligature Œ ou Æ. */
  | { readonly ok: false; readonly reason: "invalid-character"; readonly character: string };

/** Résultat de {@link normalizeWord} : le mot normalisé, ou la raison du refus. */
export type NormalizationResult =
  { readonly ok: true; readonly word: NormalizedWord } | NormalizationFailure;

/** Ligatures du français, qui comptent pour deux lettres. */
const LIGATURES: Readonly<Record<string, string>> = { œ: "oe", Œ: "OE", æ: "ae", Æ: "AE" };

/** Signes diacritiques (accents, cédille, tréma…) séparés de leur lettre par la décomposition NFD. */
const DIACRITICS = /\p{Mn}/gu;

/**
 * Des lettres latines de base, sans signe diacritique. La chaîne vide est admise : c'est ce que
 * devient un accent combinant isolé une fois son signe retiré.
 */
const BASE_LETTERS = /^[a-z]*$/i;

/**
 * Normalise un mot pour le comparer à d'autres mots du jeu.
 *
 * Chaque caractère du mot d'origine est traité indépendamment :
 * 1. une ligature Œ ou Æ est développée en deux lettres ;
 * 2. une lettre accentuée est décomposée (forme NFD) et son signe diacritique retiré ;
 * 3. ce qui reste doit être composé de lettres de a à z ou de A à Z, sinon le mot est refusé
 *    et ce caractère d'origine est signalé.
 *
 * Le mot est mis en majuscules à la fin seulement. Vérifier les lettres avant est indispensable :
 * `toUpperCase` transforme certains caractères étrangers au français en lettres latines
 * (« ß » devient « SS », la ligature « ﬁ » devient « FI »), qui seraient sinon acceptées à tort.
 *
 * Un accent écrit sous forme décomposée (« e » suivi d'un accent combinant) est accepté comme
 * la lettre accentuée correspondante. Un mot qui ne contient finalement aucune lettre est vide.
 *
 * @param input - Le mot tel qu'il est écrit (dictionnaire ou saisie d'un joueur).
 * @returns Le mot normalisé, ou la raison du refus avec le premier caractère fautif.
 *
 * @example
 * normalizeWord("œufs");          // { ok: true, word: "OEUFS" }
 * normalizeWord("créée");         // { ok: true, word: "CREEE" }
 * normalizeWord("porte-monnaie"); // { ok: false, reason: "invalid-character", character: "-" }
 */
export function normalizeWord(input: string): NormalizationResult {
  let letters = "";

  for (const character of input) {
    const expanded = (LIGATURES[character] ?? character).normalize("NFD").replace(DIACRITICS, "");
    if (!BASE_LETTERS.test(expanded)) {
      return { ok: false, reason: "invalid-character", character };
    }
    letters += expanded;
  }

  if (letters.length === 0) return { ok: false, reason: "empty" };
  return { ok: true, word: letters.toUpperCase() as NormalizedWord };
}
