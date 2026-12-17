import { BUTTONS, DEFAULTS, HIDE_DURATION } from './vars.js'
import { createButton, createElem, includesValue, isPlainObject, mergeOptions, sameValue } from './helpers.js'
import type {
    ButtonType,
    DialogCallbacks,
    DialogConfig,
    DialogContent,
    DialogOptions,
    SelectionGroup,
    SelectionItem
} from './types.js'

/** Callbacks of the action buttons */
type ActionCallback = 'okClick' | 'cancelClick' | 'yesClick' | 'noClick'

const SEARCH_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">'
    + '<path fill="currentColor" d="M9.5 3a6.5 6.5 0 0 1 5.18 10.43l5.45 5.45-1.25 1.25-5.45-5.45A6.5 6.5 0 1 1 9.5 3Zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z"/></svg>'

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

/** Counter for the ids of dialogs, so ids and radio group names never collide between dialogs */
let uid = 0

/** Options set through `duDialog.defaults()` */
let globalOptions: DialogOptions = {}

/**
 * Sets options applied to every dialog created afterwards
 * @param options Default options; `{}` resets them
 */
export function setDefaults(options: DialogOptions): void {
    globalOptions = mergeOptions<DialogOptions>(options)
}

function isGroup(item: SelectionItem | SelectionGroup): item is SelectionGroup {
    return isPlainObject(item) && typeof item.group === 'string' && Array.isArray(item.items)
}

function resolveButtons(buttons: DialogOptions['buttons']): ButtonType {
    if (typeof buttons === 'string' && Object.prototype.hasOwnProperty.call(BUTTONS, buttons)) return BUTTONS[buttons]
    if (typeof buttons === 'number' && [0, 1, 2, 3].indexOf(buttons) >= 0) return buttons as ButtonType

    throw new Error(`Unknown buttons option: ${String(buttons)}`)
}

/**
 * A dialog: an alert or confirmation message, or a single or multiple selection list
 */
export class Dialog {
    /** Resolved configuration */
    readonly config: DialogConfig
    /** Title, or `null` for none */
    readonly title: string | null
    /** Message (HTML), or the items of a selection dialog */
    readonly content: DialogContent
    /** Button set shown */
    readonly type: ButtonType
    /** Root element (scrim); created when the dialog is first shown with `init: true` */
    dialog: HTMLDivElement | null = null
    /** State of the "Don't show again" checkbox */
    optOut = false
    /** Loading state, set by `setLoading()` */
    loadingState = false
    /** Whether the Cancel button stays enabled while loading */
    loadingCancellable = false

    private readonly uid: string
    private readonly items = new Map<string, SelectionItem>()
    private wrapper: HTMLDivElement | null = null
    private body: HTMLDivElement | null = null
    private footer: HTMLDivElement | null = null
    private hideTimer: ReturnType<typeof setTimeout> | null = null
    private pulseTimer: ReturnType<typeof setTimeout> | null = null
    private returnFocus: Element | null = null
    private darkQuery: MediaQueryList | null = null
    private readonly onSchemeChange = () => this.applyDark()

    /**
     * @param title Title, or `null` for none
     * @param content Message (HTML), or the items of a selection dialog
     * @param options Dialog options
     */
    constructor(title: string | null, content: DialogContent, options?: DialogOptions) {
        const { buttons, ...rest } = mergeOptions<DialogOptions>(DEFAULTS, globalOptions, options)

        this.config = { ...rest, buttons: resolveButtons(buttons) } as DialogConfig

        if (title === undefined || (typeof title !== 'string' && title !== null))
            throw new Error('Dialog title is missing or incorrect format.')

        if (this.config.selection ? !Array.isArray(content) : typeof content !== 'string')
            throw new Error('Dialog message is missing or incorrect format.')

        this.type = this.config.selection
            ? (this.config.multiple || this.config.confirmSelect ? BUTTONS.OK_CANCEL : BUTTONS.NONE)
            : this.config.buttons
        this.title = title
        this.content = content
        this.uid = `dlg-${++uid}`

        if (!this.config.init) this.show()
    }

    /** Whether the dialog is shown */
    get isOpen(): boolean {
        return !!this.dialog && this.dialog.isConnected && this.dialog.classList.contains('dlg--open')
    }

    /**
     * Sets the loading state: shows a progress indicator and disables the action buttons
     * @param loading Loading state
     * @param cancellable Keep the Cancel button enabled
     */
    setLoading(loading: boolean, cancellable = false): void {
        this.loadingState = loading
        this.loadingCancellable = loading && cancellable
        this.applyLoading()
    }

    /** Shows the dialog */
    show(): void {
        if (this.isOpen) return

        // a dialog still fading out: finish hiding it first
        if (this.hideTimer) this.finishHide()

        // `init` dialogs are built on every show, so they reflect the last selection
        if (!this.dialog || this.config.init) this.build()

        const dialog = this.dialog as HTMLDivElement,
            active = document.activeElement

        this.returnFocus = active && !dialog.contains(active) ? active : null
        this.watchScheme(true)
        this.applyDark()

        document.body.appendChild(dialog)
        // start the transition from the hidden state
        void dialog.offsetWidth
        dialog.classList.remove('dlg--closing')
        dialog.classList.add('dlg--open')

        this.scrollToSelected()
        this.updateDividers()
        this.focusInitial()
    }

    /** Hides the dialog */
    hide(): void {
        const dialog = this.dialog

        if (!dialog || !dialog.isConnected || this.hideTimer) return

        this.setLoading(false)
        this.watchScheme(false)
        dialog.classList.remove('dlg--open')
        dialog.classList.add('dlg--closing')
        this.hideTimer = setTimeout(() => this.finishHide(), HIDE_DURATION)

        const target = this.returnFocus

        this.returnFocus = null
        if (target instanceof HTMLElement && target.isConnected) target.focus()
    }

    private finishHide(): void {
        if (this.hideTimer) clearTimeout(this.hideTimer)

        this.hideTimer = null

        if (this.dialog) {
            this.dialog.classList.remove('dlg--closing')
            this.dialog.remove()
        }
    }

    /* ---------- building ---------- */

    private build(): void {
        const config = this.config,
            title = this.title,
            dialog = createElem('div', {
                class: 'du-dialog',
                id: config.id,
                'data-theme': config.theme
            }),
            wrapper = createElem('div', {
                class: 'dlg-wrapper',
                role: this.type === BUTTONS.NONE || config.selection ? 'dialog' : 'alertdialog',
                'aria-modal': 'true',
                'aria-labelledby': title ? `${this.uid}-title` : null,
                'aria-describedby': config.selection ? null : `${this.uid}-content`,
                tabindex: -1
            }),
            body = createElem('div', { class: 'dlg-content', id: `${this.uid}-content` })

        // replace the element of an earlier build (`init` dialogs)
        if (this.dialog) this.dialog.remove()

        this.items.clear()
        this.dialog = dialog
        this.wrapper = wrapper
        this.body = body
        this.footer = null

        if (config.selection) dialog.classList.add('dlg--selection')
        if (config.multiple) dialog.classList.add('dlg--multiple')
        if (!title) dialog.classList.add('dlg--no-title')

        dialog.appendChild(wrapper)
        wrapper.appendChild(this.buildLoader())

        if (title || (config.selection && config.allowSearch)) {
            const header = createElem('div', { class: 'dlg-header' })

            if (title) header.appendChild(createElem('h2', { class: 'dlg-title', id: `${this.uid}-title` }, title))
            if (config.selection && config.allowSearch) header.appendChild(this.buildSearch())

            wrapper.appendChild(header)
        } else dialog.classList.add('dlg--no-header')

        if (config.selection) {
            setRole(body, config.multiple ? 'group' : 'radiogroup', title ? `${this.uid}-title` : null)
            ;(this.content as (SelectionItem | SelectionGroup)[]).forEach(item => this.addItem(item))
            if (config.multiple && config.maxSelect) this.enforceMax(false)
        } else body.innerHTML = this.content as string

        wrapper.appendChild(body)

        if (this.type !== BUTTONS.NONE) wrapper.appendChild(this.buildFooter())

        body.addEventListener('scroll', () => this.updateDividers(), { passive: true })
        dialog.addEventListener('click', e => this.onClick(e))
        dialog.addEventListener('change', e => this.onChange(e))
        dialog.addEventListener('input', e => this.onInput(e))
        dialog.addEventListener('keydown', e => this.onKeydown(e))

        this.applyLoading()
    }

    private buildLoader(): HTMLDivElement {
        const loader = createElem('div', { class: 'dlg-loader', role: 'progressbar', 'aria-hidden': 'true' }),
            track = createElem('div', { class: 'loader-wrapper' })

        track.appendChild(createElem('div', { class: 'loading-buffer' }))
        track.appendChild(createElem('div', { class: 'loading-indicator' }))
        loader.appendChild(track)

        return loader
    }

    private buildSearch(): HTMLDivElement {
        const field = createElem('div', { class: 'dlg-search-field' }),
            icon = createElem('span', { class: 'dlg-search-icon' })

        icon.innerHTML = SEARCH_ICON
        field.appendChild(icon)
        field.appendChild(createElem('input', {
            class: 'dlg-search',
            type: 'search',
            placeholder: this.config.searchPlaceholder,
            'aria-label': this.config.searchPlaceholder,
            'aria-controls': `${this.uid}-content`,
            autocomplete: 'off',
            spellcheck: 'false'
        }))

        return field
    }

    private buildFooter(): HTMLDivElement {
        const config = this.config,
            footer = createElem('div', { class: 'dlg-actions' })

        this.footer = footer

        if (config.optOutCb) {
            const id = `${this.uid}-opt-out`,
                group = createElem('div', { class: 'opt-out-grp' }),
                checkbox = createElem('input', { id, class: 'opt-out-cb', type: 'checkbox' })

            checkbox.checked = this.optOut
            group.appendChild(checkbox)
            group.appendChild(createElem('label', { for: id }, config.optOutText))
            footer.appendChild(group)
        }

        // DOM order is the tab order; the confirming action comes last
        const buttons: HTMLButtonElement[] = []

        if (this.type === BUTTONS.OK_CANCEL || this.type === BUTTONS.YES_NO_CANCEL)
            buttons.push(createButton('dlg-action cancel-action', config.cancelText))

        if (this.type === BUTTONS.YES_NO_CANCEL) {
            buttons.push(createButton('dlg-action no-action', config.noText))
            buttons.push(createButton('dlg-action yes-action', config.yesText))
        } else buttons.push(createButton('dlg-action ok-action', config.okText))

        buttons.forEach(b => footer.appendChild(b))

        return footer
    }

    private addItem(item: SelectionItem | SelectionGroup): void {
        const body = this.body as HTMLDivElement

        if (isGroup(item)) {
            body.appendChild(createElem('div', { class: 'dlg-select-item select--group', role: 'presentation' }, item.group))
            item.items.forEach(i => this.addItem(i))

            return
        }

        const config = this.config,
            id = `${this.uid}-item-${this.items.size}`,
            value = this.valueOf(item),
            row = createElem('div', { class: 'dlg-select-item' }),
            input = createElem('input', {
                class: config.multiple ? 'dlg-select-checkbox' : 'dlg-select-radio',
                id,
                name: `${this.uid}-selection`,
                type: config.multiple ? 'checkbox' : 'radio',
                value: value === null || value === undefined ? '' : String(value)
            }),
            label = createElem('label', { class: 'dlg-select-lbl', for: id }),
            render = config.callbacks && config.callbacks.itemRender

        input.checked = config.multiple ? includesValue(config.selectedValue, value) : sameValue(config.selectedValue, value)

        // the item text is text, not HTML; `itemRender` returns HTML
        if (render) label.innerHTML = render.call(this, item)
        else label.appendChild(createElem('span', { class: 'select-item' }, this.textOf(item)))

        this.items.set(id, item)
        row.appendChild(input)
        row.appendChild(label)
        body.appendChild(row)
    }

    /* ---------- events ---------- */

    private onClick(e: MouseEvent): void {
        const target = e.target as Element

        // scrim
        if (target === this.dialog) {
            if (this.type === BUTTONS.NONE) this.hide()
            else this.pulse()

            return
        }

        const button = target.closest<HTMLButtonElement>('.dlg-action')

        if (!button || button.disabled || !this.footer || !this.footer.contains(button)) return

        if (button.classList.contains('ok-action')) {
            if (this.config.selection && this.config.multiple) this.confirmMultiple(e)
            else if (this.config.selection) this.confirmSingle(e)
            else this.runAction('okClick', e)
        } else if (button.classList.contains('yes-action')) this.runAction('yesClick', e)
        else if (button.classList.contains('no-action')) this.runAction('noClick', e)
        else if (button.classList.contains('cancel-action')) this.runAction('cancelClick', e)
    }

    private onChange(e: Event): void {
        const target = e.target as HTMLInputElement,
            callbacks = this.callbacks

        if (target.classList.contains('dlg-select-radio')) {
            if (target.checked && !this.config.confirmSelect) this.select(e, target)
        } else if (target.classList.contains('dlg-select-checkbox')) {
            if (this.config.maxSelect) this.enforceMax(target.checked)
        } else if (target.classList.contains('opt-out-cb')) {
            this.optOut = target.checked
            if (callbacks.optOutChanged) callbacks.optOutChanged.call(this, target.checked)
        }
    }

    private onInput(e: Event): void {
        const target = e.target as HTMLInputElement

        if (target.classList.contains('dlg-search')) this.filter(target.value)
    }

    private onKeydown(e: KeyboardEvent): void {
        if (e.key === 'Escape' || e.key === 'Esc') {
            // a search field clears itself first
            const target = e.target as HTMLInputElement

            e.preventDefault()

            if (target.classList && target.classList.contains('dlg-search') && target.value) {
                target.value = ''
                this.filter('')

                return
            }

            e.stopPropagation()

            const cancel = this.footer && this.footer.querySelector<HTMLButtonElement>('.cancel-action')

            if (this.type === BUTTONS.NONE) this.hide()
            else if (cancel && !cancel.disabled) cancel.click()
            else this.pulse()
        } else if (e.key === 'Tab') this.trapFocus(e)
    }

    /* ---------- actions ---------- */

    private get callbacks(): DialogCallbacks {
        return this.config.callbacks || {}
    }

    private runAction(name: ActionCallback, e: MouseEvent): void {
        const callback = this.callbacks[name]

        if (callback) {
            callback.call(this, e)
            if (this.config.hideOnAction) this.hide()
        } else this.hide()
    }

    /** Single selection: an item was picked (or confirmed with OK) */
    private select(e: Event, input: HTMLInputElement): void {
        const item = this.items.get(input.id) as SelectionItem,
            value = this.valueOf(item),
            callback = this.callbacks.itemSelect

        this.config.selectedValue = value
        this.hide()

        if (callback) callback.call({ value }, e, item)
    }

    private confirmSingle(e: Event): void {
        const checked = this.inputs(':checked')[0]

        if (checked) this.select(e, checked)
        else this.pulse()
    }

    private confirmMultiple(e: Event): void {
        const items = this.inputs(':checked').map(input => this.items.get(input.id) as SelectionItem),
            values = items.map(item => this.valueOf(item)),
            callbacks = this.callbacks

        if (values.length < this.config.minSelect) {
            this.pulse()
            if (callbacks.minRequired) callbacks.minRequired.call(this, this.config.minSelect)

            return
        }

        this.config.selectedValue = values
        this.hide()

        if (callbacks.itemSelect) callbacks.itemSelect.call({ value: values }, e, items)
    }

    /**
     * Disables the unchecked items once `maxSelect` items are checked
     * @param notify Call `maxReached` if the maximum was just reached
     */
    private enforceMax(notify: boolean): void {
        const max = this.config.maxSelect

        if (!max) return

        const reached = this.inputs(':checked').length >= max

        this.inputs(':not(:checked)').forEach(input => {
            input.disabled = reached
            ;(input.parentNode as HTMLElement).classList.toggle('item--disabled', reached)
        })

        const callback = this.callbacks.maxReached

        if (reached && notify && callback) callback.call(this, max)
    }

    /** Hides the items that don't match the keyword, and the groups left empty */
    private filter(keyword: string): void {
        const body = this.body as HTMLDivElement,
            onSearch = this.callbacks.onSearch,
            needle = keyword.toLowerCase()
        let group: HTMLElement | null = null, groupHasMatch = false

        const closeGroup = () => {
            if (group) group.classList.toggle('item--nomatch', !groupHasMatch)
        }

        Array.prototype.forEach.call(body.children, (row: HTMLElement) => {
            if (row.classList.contains('select--group')) {
                closeGroup()
                group = row
                groupHasMatch = false

                return
            }

            const input = row.querySelector('input'),
                item = input && this.items.get(input.id)

            if (item === undefined || item === null) return

            const matched = onSearch
                ? !!onSearch.call(this, item, keyword)
                : this.textOf(item).toLowerCase().indexOf(needle) >= 0

            row.classList.toggle('item--nomatch', !matched)
            if (matched) groupHasMatch = true
        })

        closeGroup()
        this.updateDividers()
    }

    /* ---------- presentation ---------- */

    private inputs(filter: string): HTMLInputElement[] {
        const body = this.body

        if (!body) return []

        return Array.prototype.slice.call(body.querySelectorAll(`.dlg-select-item > input${filter}`))
    }

    private valueOf(item: SelectionItem): unknown {
        return isPlainObject(item) ? item[this.config.valueField] : item
    }

    private textOf(item: SelectionItem): string {
        const text = isPlainObject(item) ? item[this.config.textField] : item

        return text === null || text === undefined ? '' : String(text)
    }

    private applyLoading(): void {
        const dialog = this.dialog

        if (!dialog) return

        dialog.classList.toggle('dlg--loading', this.loadingState)

        if (this.wrapper) {
            if (this.loadingState) this.wrapper.setAttribute('aria-busy', 'true')
            else this.wrapper.removeAttribute('aria-busy')
        }

        if (!this.footer) return

        Array.prototype.forEach.call(this.footer.querySelectorAll('.dlg-action'), (button: HTMLButtonElement) => {
            button.disabled = this.loadingState && !(this.loadingCancellable && button.classList.contains('cancel-action'))
        })
    }

    private applyDark(): void {
        if (!this.dialog) return

        const mode = this.config.dark,
            dark = mode === 'auto' ? !!(this.darkQuery && this.darkQuery.matches) : !!mode

        this.dialog.classList.toggle('dlg--dark', dark)
    }

    /** Follows system color scheme changes while shown (`dark: 'auto'`) */
    private watchScheme(on: boolean): void {
        if (on) {
            if (this.config.dark !== 'auto' || this.darkQuery || typeof window.matchMedia !== 'function') return

            this.darkQuery = window.matchMedia('(prefers-color-scheme: dark)')

            if (this.darkQuery.addEventListener) this.darkQuery.addEventListener('change', this.onSchemeChange)
            else this.darkQuery.addListener(this.onSchemeChange)
        } else if (this.darkQuery) {
            if (this.darkQuery.removeEventListener) this.darkQuery.removeEventListener('change', this.onSchemeChange)
            else this.darkQuery.removeListener(this.onSchemeChange)

            this.darkQuery = null
        }
    }

    /** Shows dividers above and below the content when it scrolls */
    private updateDividers(): void {
        const body = this.body

        if (!body) return

        body.classList.toggle('content--scrolled', body.scrollTop > 0)
        body.classList.toggle('content--more', body.scrollTop + body.clientHeight < body.scrollHeight - 1)
    }

    /** Single selection: scrolls the selected item into view */
    private scrollToSelected(): void {
        const body = this.body

        if (!body || !this.config.selection || this.config.multiple) return

        const checked = this.inputs(':checked')[0]

        if (!checked) return

        const row = checked.parentNode as HTMLElement

        body.scrollTop = Math.max(0, row.offsetTop - (body.clientHeight - row.offsetHeight) / 2)
    }

    private focusInitial(): void {
        const buttons = this.footer ? this.footer.querySelectorAll<HTMLButtonElement>('.dlg-action:not(:disabled)') : [],
            checked = this.inputs(':checked')[0],
            target: HTMLElement | null = buttons.length ? buttons[buttons.length - 1] : (checked || this.wrapper)

        if (target) target.focus({ preventScroll: true })
    }

    /** Keeps Tab and Shift+Tab within the dialog */
    private trapFocus(e: KeyboardEvent): void {
        const wrapper = this.wrapper

        if (!wrapper) return

        const radiosSeen: Record<string, boolean> = {},
            focusable = (Array.prototype.slice.call(wrapper.querySelectorAll(FOCUSABLE)) as HTMLElement[])
                .filter(el => !el.closest('.item--nomatch'))
                // a radio group is a single tab stop: its checked radio, or the first one
                .filter(el => {
                    if (!(el instanceof HTMLInputElement) || el.type !== 'radio') return true

                    const checked = wrapper.querySelector<HTMLInputElement>(`input[type="radio"][name="${el.name}"]:checked`)

                    if (checked) return el === checked
                    if (radiosSeen[el.name]) return false

                    return (radiosSeen[el.name] = true)
                })

        if (!focusable.length) {
            e.preventDefault()
            wrapper.focus()

            return
        }

        const first = focusable[0],
            last = focusable[focusable.length - 1],
            active = document.activeElement

        if (e.shiftKey && (active === first || active === wrapper)) {
            e.preventDefault()
            last.focus()
        } else if (!e.shiftKey && active === last) {
            e.preventDefault()
            first.focus()
        }
    }

    /** Briefly scales the dialog: feedback that it can't be dismissed that way */
    private pulse(): void {
        const dialog = this.dialog

        if (!dialog) return

        if (this.pulseTimer) clearTimeout(this.pulseTimer)

        dialog.classList.remove('dlg--pulse')
        void dialog.offsetWidth
        dialog.classList.add('dlg--pulse')
        this.pulseTimer = setTimeout(() => {
            dialog.classList.remove('dlg--pulse')
            this.pulseTimer = null
        }, HIDE_DURATION)
    }
}

function setRole(el: HTMLElement, role: string, labelledBy: string | null): void {
    el.setAttribute('role', role)
    if (labelledBy) el.setAttribute('aria-labelledby', labelledBy)
}
