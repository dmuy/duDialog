import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import duDialog, { Dialog, type SelectionItem } from './duDialog.js'

const fruits = [{ id: 1, name: 'Apple' }, { id: 2, name: 'Banana' }, { id: 3, name: 'Mango' }, { id: 4, name: 'Orange' }]

function root(dlg: Dialog): HTMLDivElement {
    if (!dlg.dialog) throw new Error('dialog not built')

    return dlg.dialog
}

function q<T extends Element = HTMLElement>(dlg: Dialog, selector: string): T {
    const el = root(dlg).querySelector<T>(selector)

    if (!el) throw new Error(`no ${selector}`)

    return el
}

function inputs(dlg: Dialog): HTMLInputElement[] {
    return Array.from(root(dlg).querySelectorAll<HTMLInputElement>('.dlg-select-item > input'))
}

/** Checks an input the way a click on its label does */
function pick(input: HTMLInputElement): void {
    input.click()
}

function key(dlg: Dialog, k: string, target?: Element): KeyboardEvent {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })

    ;(target || q(dlg, '.dlg-wrapper')).dispatchEvent(e)

    return e
}

function search(dlg: Dialog, keyword: string): void {
    const field = q<HTMLInputElement>(dlg, '.dlg-search')

    field.value = keyword
    field.dispatchEvent(new Event('input', { bubbles: true }))
}

const visible = (dlg: Dialog) => Array.from(root(dlg).querySelectorAll('.dlg-select-item:not(.item--nomatch)')).map(el => el.textContent)

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
    duDialog.defaults({})
})

describe('duDialog()', () => {
    it('shows a message dialog with an OK button', () => {
        const dlg = duDialog('Title', 'Some <b>HTML</b> message')

        expect(dlg).toBeInstanceOf(Dialog)
        expect(dlg.isOpen).toBe(true)
        expect(q(dlg, '.dlg-title').textContent).toBe('Title')
        expect(q(dlg, '.dlg-content b').textContent).toBe('HTML')
        expect(Array.from(root(dlg).querySelectorAll('.dlg-action')).map(b => b.textContent)).toEqual(['OK'])

        const wrapper = q(dlg, '.dlg-wrapper')

        expect(wrapper.getAttribute('role')).toBe('alertdialog')
        expect(wrapper.getAttribute('aria-modal')).toBe('true')
        expect(document.getElementById(wrapper.getAttribute('aria-labelledby') as string)?.textContent).toBe('Title')
    })

    it('OK hides the dialog and removes it after the transition', () => {
        const dlg = duDialog('Title', 'Message')

        q(dlg, '.ok-action').click()

        expect(dlg.isOpen).toBe(false)
        expect(root(dlg).classList.contains('dlg--closing')).toBe(true)
        expect(document.body.contains(root(dlg))).toBe(true)

        vi.advanceTimersByTime(200)

        expect(document.body.contains(root(dlg))).toBe(false)
    })

    it('validates the title and content', () => {
        expect(() => duDialog(undefined as never, 'x')).toThrow(/title/)
        expect(() => duDialog('t', ['a'] as never)).toThrow(/message/)
        expect(() => duDialog('t', 'a', { selection: true })).toThrow(/message/)
        expect(() => duDialog('t', 'a', { buttons: 9 as never })).toThrow(/buttons/)
    })

    it('exposes the button constants and accepts button names', () => {
        expect([duDialog.NONE, duDialog.DEFAULT, duDialog.OK_CANCEL, duDialog.YES_NO_CANCEL]).toEqual([0, 1, 2, 3])

        const dlg = duDialog(null, 'Save?', { buttons: 'YES_NO_CANCEL' })

        expect(Array.from(root(dlg).querySelectorAll('.dlg-action')).map(b => b.className))
            .toEqual(['dlg-action cancel-action', 'dlg-action no-action', 'dlg-action yes-action'])
        expect(root(dlg).classList.contains('dlg--no-title')).toBe(true)
    })

    it('`init` builds the dialog on show()', () => {
        const dlg = duDialog('Title', 'Message', { init: true })

        expect(dlg.dialog).toBeNull()
        dlg.setLoading(true) // no dialog yet: must not throw

        dlg.show()

        expect(dlg.isOpen).toBe(true)
        expect(root(dlg).classList.contains('dlg--loading')).toBe(true)
    })

    it('applies `defaults()` to dialogs created afterwards', () => {
        duDialog.defaults({ okText: 'Got it', dark: true })

        const dlg = duDialog('Title', 'Message')

        expect(q(dlg, '.ok-action').textContent).toBe('Got it')
        expect(root(dlg).classList.contains('dlg--dark')).toBe(true)
    })

    it('sets the id and theme; blue by default, none with `theme: null`', () => {
        const dlg = duDialog('Title', 'Message', { id: 'my-dialog', theme: 'teal' })

        expect(root(dlg).id).toBe('my-dialog')
        expect(root(dlg).dataset.theme).toBe('teal')
        expect(root(duDialog('Title', 'Message')).dataset.theme).toBe('blue')
        expect(root(duDialog('Title', 'Message', { theme: null })).hasAttribute('data-theme')).toBe(false)
    })
})

describe('actions', () => {
    it('passes the click event to the callbacks, with the dialog as `this`', () => {
        let self: unknown = null
        const okClick = vi.fn(function (this: Dialog, _e: MouseEvent) { self = this })
        const dlg = duDialog('Title', 'Message', { buttons: duDialog.OK_CANCEL, callbacks: { okClick } })

        q(dlg, '.ok-action').click()

        expect(okClick).toHaveBeenCalledTimes(1)
        expect(okClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
        expect(self).toBe(dlg)
        // a callback keeps the dialog open unless `hideOnAction`
        expect(dlg.isOpen).toBe(true)
    })

    it('clicks on the button label reach the button', () => {
        const yesClick = vi.fn(), noClick = vi.fn()
        const dlg = duDialog(null, 'Save?', { buttons: duDialog.YES_NO_CANCEL, hideOnAction: true, callbacks: { yesClick, noClick } })

        q(dlg, '.yes-action .dlg-action-label').click()

        expect(yesClick).toHaveBeenCalledTimes(1)
        expect(noClick).not.toHaveBeenCalled()
        expect(dlg.isOpen).toBe(false)
    })

    it('scrim click hides a dialog without buttons and pulses others', () => {
        const alert = duDialog('Title', 'Message')

        root(alert).click()

        expect(alert.isOpen).toBe(true)
        expect(root(alert).classList.contains('dlg--pulse')).toBe(true)

        const none = duDialog('Title', 'Message', { buttons: duDialog.NONE })

        root(none).click()

        expect(none.isOpen).toBe(false)
    })

    it('Escape runs Cancel, hides a dialog without buttons and pulses an OK-only dialog', () => {
        const cancelClick = vi.fn()
        const confirm = duDialog('Title', 'Message', { buttons: 'OK_CANCEL', callbacks: { cancelClick } })

        expect(key(confirm, 'Escape').defaultPrevented).toBe(true)
        expect(cancelClick).toHaveBeenCalledTimes(1)

        const none = duDialog('Title', 'Message', { buttons: 'NONE' })

        key(none, 'Escape')
        expect(none.isOpen).toBe(false)

        const alert = duDialog('Title', 'Message')

        key(alert, 'Escape')
        expect(alert.isOpen).toBe(true)
        expect(root(alert).classList.contains('dlg--pulse')).toBe(true)
    })

    it('setLoading disables the buttons, except Cancel when cancellable', () => {
        const dlg = duDialog(null, 'Save?', { buttons: duDialog.YES_NO_CANCEL })
        const disabled = () => Array.from(root(dlg).querySelectorAll<HTMLButtonElement>('.dlg-action')).map(b => b.disabled)

        dlg.setLoading(true, true)

        expect(disabled()).toEqual([false, true, true])
        expect(q(dlg, '.dlg-wrapper').getAttribute('aria-busy')).toBe('true')

        dlg.setLoading(true)
        expect(disabled()).toEqual([true, true, true])

        // a disabled button does nothing, and Escape doesn't close a loading dialog
        q(dlg, '.cancel-action').click()
        key(dlg, 'Escape')
        expect(dlg.isOpen).toBe(true)

        dlg.setLoading(false)
        expect(disabled()).toEqual([false, false, false])
        expect(root(dlg).classList.contains('dlg--loading')).toBe(false)
    })

    it('reports the opt-out checkbox', () => {
        const optOutChanged = vi.fn()
        const dlg = duDialog('Title', 'Message', { optOutCb: true, optOutText: 'Never again', callbacks: { optOutChanged } })
        const checkbox = q<HTMLInputElement>(dlg, '.opt-out-cb')

        expect(q(dlg, '.opt-out-grp label').textContent).toBe('Never again')
        expect(q<HTMLLabelElement>(dlg, '.opt-out-grp label').htmlFor).toBe(checkbox.id)

        checkbox.click()

        expect(dlg.optOut).toBe(true)
        expect(optOutChanged).toHaveBeenCalledWith(true)
    })
})

describe('show and hide', () => {
    it('can be shown again after hiding', () => {
        const dlg = duDialog('Title', 'Message')

        dlg.hide()
        vi.advanceTimersByTime(200)
        dlg.show()

        expect(dlg.isOpen).toBe(true)
        expect(document.body.contains(root(dlg))).toBe(true)
        expect(root(dlg).classList.contains('dlg--closing')).toBe(false)
    })

    it('can be shown again while still fading out', () => {
        const dlg = duDialog('Title', 'Message', { init: true })

        dlg.show()
        dlg.hide()
        dlg.show()
        vi.advanceTimersByTime(500)

        expect(dlg.isOpen).toBe(true)
        expect(document.querySelectorAll('.du-dialog').length).toBe(1)
    })

    it('hide() twice and before showing does not throw', () => {
        const dlg = duDialog('Title', 'Message')

        dlg.hide()
        dlg.hide()
        expect(() => vi.advanceTimersByTime(500)).not.toThrow()

        expect(() => duDialog('Title', 'Message', { init: true }).hide()).not.toThrow()
    })

    it('focuses its own confirming button and gives focus back on hide', () => {
        const trigger = document.createElement('button')

        document.body.appendChild(trigger)
        trigger.focus()

        const dlg = duDialog('Title', 'Message', { buttons: 'OK_CANCEL' })

        expect(document.activeElement).toBe(q(dlg, '.ok-action'))

        // a dialog without buttons doesn't focus another dialog's button
        const list = duDialog('Pick', ['One'], { selection: true })

        expect(root(list).contains(document.activeElement)).toBe(true)

        list.hide()
        expect(document.activeElement).toBe(q(dlg, '.ok-action'))

        dlg.hide()
        expect(document.activeElement).toBe(trigger)
    })

    it('keeps Tab within the dialog', () => {
        const dlg = duDialog('Title', 'Message', { buttons: 'OK_CANCEL' })
        const cancel = q(dlg, '.cancel-action'), ok = q(dlg, '.ok-action')

        ok.focus()
        expect(key(dlg, 'Tab', ok).defaultPrevented).toBe(true)
        expect(document.activeElement).toBe(cancel)

        key(dlg, 'Tab', cancel) // not the last one: the browser moves focus
        expect(document.activeElement).toBe(cancel)

        const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })

        cancel.dispatchEvent(e)
        expect(document.activeElement).toBe(ok)
    })

    it('follows the system color scheme with `dark: "auto"`', () => {
        let listener: (() => void) | null = null
        const query = {
            matches: true,
            addEventListener: (_: string, fn: () => void) => { listener = fn },
            removeEventListener: vi.fn()
        }

        window.matchMedia = vi.fn(() => query) as never

        const dlg = duDialog('Title', 'Message', { dark: 'auto' })

        expect(root(dlg).classList.contains('dlg--dark')).toBe(true)

        query.matches = false
        ;(listener as unknown as () => void)()

        expect(root(dlg).classList.contains('dlg--dark')).toBe(false)

        dlg.hide()
        expect(query.removeEventListener).toHaveBeenCalled()
    })
})

describe('single selection', () => {
    it('selects on change, with the typed value as `this.value`', () => {
        let value: unknown = null
        const itemSelect = vi.fn(function (this: { value: unknown }, _e: Event, _item: unknown) { value = this.value })
        const dlg = duDialog('Fruit', fruits, { selection: true, valueField: 'id', textField: 'name', callbacks: { itemSelect } })

        expect(dlg.type).toBe(duDialog.NONE)
        expect(q(dlg, '.dlg-content').getAttribute('role')).toBe('radiogroup')

        pick(inputs(dlg)[1])

        expect(dlg.isOpen).toBe(false)
        expect(value).toBe(2)
        expect(itemSelect.mock.calls[0][1]).toBe(fruits[1])
        expect(dlg.config.selectedValue).toBe(2)
    })

    it('preselects the selected value, given as a number or a string', () => {
        const a = duDialog('Fruit', fruits, { selection: true, valueField: 'id', textField: 'name', selectedValue: 3 }),
            b = duDialog('Fruit', fruits, { selection: true, valueField: 'id', textField: 'name', selectedValue: '3' })

        expect(inputs(a).map(i => i.checked)).toEqual([false, false, true, false])
        expect(inputs(b).map(i => i.checked)).toEqual([false, false, true, false])
        // the selected radio gets focus when there are no buttons
        expect(document.activeElement).toBe(inputs(b)[2])
    })

    it('keeps dialogs apart: ids, labels and radio groups are unique', () => {
        const a = duDialog('A', ['One', 'Two'], { selection: true, confirmSelect: true }),
            b = duDialog('B', ['One', 'Two'], { selection: true, confirmSelect: true })
        const ids = [...inputs(a), ...inputs(b)].map(i => i.id)

        expect(new Set(ids).size).toBe(4)
        expect(inputs(a)[0].name).not.toBe(inputs(b)[0].name)

        pick(inputs(a)[0])
        pick(inputs(b)[1])

        expect(inputs(a)[0].checked).toBe(true)
        expect(inputs(b)[1].checked).toBe(true)

        // a label toggles the input of its own dialog
        root(b).querySelector<HTMLLabelElement>('.dlg-select-lbl')?.click()
        expect(inputs(b)[0].checked).toBe(true)
        expect(inputs(a)[0].checked).toBe(true)
    })

    it('handles items with the same value but different spacing', () => {
        const itemSelect = vi.fn()
        const dlg = duDialog('Pick', ['a b', 'ab'], { selection: true, callbacks: { itemSelect } })

        pick(inputs(dlg)[1])

        expect(itemSelect.mock.calls[0][1]).toBe('ab')
    })

    it('confirmSelect: OK confirms, OK without selection pulses', () => {
        const itemSelect = vi.fn()
        const dlg = duDialog('Fruit', ['Apple', 'Banana'], { selection: true, confirmSelect: true, callbacks: { itemSelect } })

        q(dlg, '.ok-action').click()
        expect(dlg.isOpen).toBe(true)
        expect(root(dlg).classList.contains('dlg--pulse')).toBe(true)

        pick(inputs(dlg)[0])
        expect(dlg.isOpen).toBe(true)

        q(dlg, '.ok-action').click()
        expect(dlg.isOpen).toBe(false)
        expect(itemSelect.mock.calls[0][1]).toBe('Apple')
    })

    it('renders item text as text, and itemRender output as HTML', () => {
        const plain = duDialog('Pick', ['<img src=x onerror=alert(1)>'], { selection: true })

        expect(root(plain).querySelector('img')).toBeNull()
        expect(q(plain, '.select-item').textContent).toBe('<img src=x onerror=alert(1)>')

        const custom = duDialog('Pick', ['Apple'], { selection: true, callbacks: { itemRender: i => `<b>${String(i)}</b>` } })

        expect(q(custom, '.dlg-select-lbl b').textContent).toBe('Apple')
    })
})

describe('multiple selection', () => {
    const options = { selection: true, multiple: true, valueField: 'id', textField: 'name' }

    it('closes on OK even without an itemSelect callback', () => {
        const dlg = duDialog('Fruits', fruits, options)

        pick(inputs(dlg)[0])
        q(dlg, '.ok-action').click()

        expect(dlg.isOpen).toBe(false)
        expect(dlg.config.selectedValue).toEqual([1])
    })

    it('passes the selected items and values', () => {
        let values: unknown = null
        const itemSelect = vi.fn(function (this: { value: unknown }, _e: Event, _items: unknown) { values = this.value })
        const dlg = duDialog('Fruits', fruits, { ...options, selectedValue: [2], callbacks: { itemSelect } })

        expect(inputs(dlg).map(i => i.checked)).toEqual([false, true, false, false])

        pick(inputs(dlg)[3])
        q(dlg, '.ok-action').click()

        expect(values).toEqual([2, 4])
        expect(itemSelect.mock.calls[0][1]).toEqual([fruits[1], fruits[3]])
    })

    it('requires minSelect items', () => {
        const minRequired = vi.fn(), itemSelect = vi.fn()
        const dlg = duDialog('Fruits', fruits, { ...options, minSelect: 2, callbacks: { minRequired, itemSelect } })

        pick(inputs(dlg)[0])
        q(dlg, '.ok-action').click()

        expect(dlg.isOpen).toBe(true)
        expect(minRequired).toHaveBeenCalledWith(2)
        expect(itemSelect).not.toHaveBeenCalled()
    })

    it('disables the other items at maxSelect, and reports it only on user selection', () => {
        const maxReached = vi.fn()
        const dlg = duDialog('Fruits', fruits, { ...options, maxSelect: 2, selectedValue: [1, 2], callbacks: { maxReached } })

        expect(inputs(dlg).map(i => i.disabled)).toEqual([false, false, true, true])
        expect(maxReached).not.toHaveBeenCalled()

        pick(inputs(dlg)[0])
        expect(inputs(dlg).map(i => i.disabled)).toEqual([false, false, false, false])

        pick(inputs(dlg)[2])
        expect(inputs(dlg).map(i => i.disabled)).toEqual([true, false, false, true])
        expect(root(dlg).querySelectorAll('.item--disabled').length).toBe(2)
        expect(maxReached).toHaveBeenCalledWith(2)
    })
})

describe('search', () => {
    it('filters items, and hides groups left without matches', () => {
        const groups = [
            { group: 'Red', items: ['Cherry', 'Strawberry'] },
            { group: 'Green', items: ['Kiwi', 'Lime'] }
        ]
        const dlg = duDialog('Fruits', groups, { selection: true, multiple: true, allowSearch: true })

        expect(visible(dlg)).toEqual(['Red', 'Cherry', 'Strawberry', 'Green', 'Kiwi', 'Lime'])

        search(dlg, 'BERRY')
        expect(visible(dlg)).toEqual(['Red', 'Strawberry'])

        search(dlg, '')
        expect(visible(dlg)).toEqual(['Red', 'Cherry', 'Strawberry', 'Green', 'Kiwi', 'Lime'])
    })

    it('works without a title and with numeric item text', () => {
        const dlg = duDialog(null, [{ value: 1, item: 2020 }, { value: 2, item: 2021 }], { selection: true, allowSearch: true })

        expect(q(dlg, '.dlg-header .dlg-search')).toBeTruthy()

        search(dlg, '21')
        expect(visible(dlg)).toEqual(['2021'])
    })

    it('uses onSearch when given', () => {
        const onSearch = vi.fn((item: SelectionItem, keyword: string) => String(item).startsWith(keyword))
        const dlg = duDialog('Fruits', ['Apple', 'Pineapple'], { selection: true, allowSearch: true, callbacks: { onSearch } })

        search(dlg, 'App')

        expect(visible(dlg)).toEqual(['Apple'])
        expect(onSearch).toHaveBeenCalledWith('Apple', 'App')
    })

    it('Escape clears a filled search field before closing the dialog', () => {
        const dlg = duDialog('Fruits', ['Apple'], { selection: true, allowSearch: true })
        const field = q<HTMLInputElement>(dlg, '.dlg-search')

        search(dlg, 'x')
        expect(visible(dlg)).toEqual([])

        key(dlg, 'Escape', field)
        expect(dlg.isOpen).toBe(true)
        expect(field.value).toBe('')
        expect(visible(dlg)).toEqual(['Apple'])

        key(dlg, 'Escape', field)
        expect(dlg.isOpen).toBe(false)
    })
})
