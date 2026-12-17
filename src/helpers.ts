/**
 * Creates an HTML element
 * @param tag HTML tag name
 * @param attributes Attributes to set; `null` or `false` leaves an attribute out
 * @param text Text content
 */
export function createElem<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    attributes?: Record<string, string | number | boolean | null | undefined> | null,
    text?: string | number
): HTMLElementTagNameMap[K] {
    const el = document.createElement(tag)

    if (attributes) setAttributes(el, attributes)
    if (text !== undefined) el.textContent = String(text)

    return el
}

/**
 * Sets attributes on an element: `null`, `undefined` and `false` remove the attribute, `true` sets it empty
 * @param el HTML element
 * @param attrs Attributes to set
 */
export function setAttributes(el: Element, attrs: Record<string, string | number | boolean | null | undefined>): void {
    Object.keys(attrs).forEach(name => {
        const value = attrs[name]

        if (value === null || value === undefined || value === false) el.removeAttribute(name)
        else el.setAttribute(name, value === true ? '' : String(value))
    })
}

/**
 * Creates a `<button type="button">`
 * @param className Class name
 * @param text Text content
 */
export function createButton(className: string, text: string): HTMLButtonElement {
    const button = createElem('button', { type: 'button', class: className })

    // label in its own element, so the state layer (`::after`) doesn't affect the text
    button.appendChild(createElem('span', { class: 'dlg-action-label' }, text))

    return button
}

/** Plain object check (not arrays, elements, dates…) */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
    return Object.prototype.toString.call(value) === '[object Object]'
}

/**
 * Merges option objects into a new object; nested plain objects (`callbacks`) are merged too,
 * `undefined` values are skipped and arrays are copied
 * @param sources Option objects, later ones win
 */
export function mergeOptions<T extends object>(...sources: (Partial<T> | null | undefined)[]): T {
    const result: Record<string, unknown> = {}

    sources.forEach(source => {
        if (!source) return

        Object.keys(source).forEach(key => {
            const value = (source as Record<string, unknown>)[key]

            if (value === undefined) return

            if (isPlainObject(value)) {
                result[key] = mergeOptions(isPlainObject(result[key]) ? result[key] as object : {}, value)
            } else result[key] = Array.isArray(value) ? value.slice() : value
        })
    })

    return result as T
}

/**
 * Loose equality of selection values: `1` and `'1'` are the same value, since
 * values set from inputs or HTML attributes are strings
 */
export function sameValue(a: unknown, b: unknown): boolean {
    return a === b || (a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b))
}

/**
 * Determines if `value` is in `values`
 * @param values Array of values (anything else is treated as empty)
 * @param value Value to look for
 */
export function includesValue(values: unknown, value: unknown): boolean {
    return Array.isArray(values) && values.some(v => sameValue(v, value))
}

