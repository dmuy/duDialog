/**
 * Creates an HTML element
 * @param tag HTML tag name
 * @param attributes Attributes to set; `null` or `false` leaves an attribute out
 * @param text Text content
 */
export declare function createElem<K extends keyof HTMLElementTagNameMap>(tag: K, attributes?: Record<string, string | number | boolean | null | undefined> | null, text?: string | number): HTMLElementTagNameMap[K];
/**
 * Sets attributes on an element: `null`, `undefined` and `false` remove the attribute, `true` sets it empty
 * @param el HTML element
 * @param attrs Attributes to set
 */
export declare function setAttributes(el: Element, attrs: Record<string, string | number | boolean | null | undefined>): void;
/**
 * Creates a `<button type="button">`
 * @param className Class name
 * @param text Text content
 */
export declare function createButton(className: string, text: string): HTMLButtonElement;
/** Plain object check (not arrays, elements, dates…) */
export declare function isPlainObject(value: unknown): value is Record<string, unknown>;
/**
 * Merges option objects into a new object; nested plain objects (`callbacks`) are merged too,
 * `undefined` values are skipped and arrays are copied
 * @param sources Option objects, later ones win
 */
export declare function mergeOptions<T extends object>(...sources: (Partial<T> | null | undefined)[]): T;
/**
 * Loose equality of selection values: `1` and `'1'` are the same value, since
 * values set from inputs or HTML attributes are strings
 */
export declare function sameValue(a: unknown, b: unknown): boolean;
/**
 * Determines if `value` is in `values`
 * @param values Array of values (anything else is treated as empty)
 * @param value Value to look for
 */
export declare function includesValue(values: unknown, value: unknown): boolean;
