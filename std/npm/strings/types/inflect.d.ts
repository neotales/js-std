/**
 * This function adds pluralization support to every String object.
 * @param str The subject string.
 * @param plural Overrides normal output with said String.(optional)
 * @returns Singular English language nouns are returned in plural form.
 * @example
 * ```ts
 * import { pluralize } from "@neotales/strings/inflect";
 *
 * pluralize("person"); // "people"
 * pluralize("Hat"); // "Hats"
 * ```

 */
export declare function pluralize(str: string, plural?: string): string;
/**
 * This function adds singularization support to every String object.
 * @param str The subject string.
 * @param singular Overrides normal output with said String.(optional)
 * @returns Plural English language nouns are returned in singular form.
 * @example
 * ```ts
 * import { singularize } from "@neotales/strings/inflect";
 *
 * singularize("people"); // "person"
 * singularize("Hats"); // "Hat"
 * ```

 */
export declare function singularize(str: string, singular?: string): string;
/**
 * Converts a word to singular or plural form based on a count.
 * @param str The word to inflect.
 * @param count The count used to choose singular (`1`) or plural (all other numbers).
 * @param singular Optional singular override.
 * @param plural Optional plural override.
 * @returns The inflected word.
 * @example
 * ```typescript
 * import { inflect } from "@neotales/strings";
 *
 * inflect("people", 1); // "person"
 * inflect("person", 2); // "people"
 * ```
 */
export declare function inflect(str: string, count: number, singular?: string, plural?: string): string;
