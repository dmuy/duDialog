[![vanilla js](https://img.shields.io/npm/dt/@dmuy/dialog?style=flat-square)](https://www.npmjs.com/package/@dmuy/dialog)

<a href='https://ko-fi.com/dionleeuy' target='_blank'><img height='36' style='border:0px;height:36px;' src='https://cdn.ko-fi.com/cdn/kofi1.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

A Material Design 3 dialog plugin: alerts, confirmations, and single or multiple selection dialogs. No dependencies, no markup needed.

## Documentation
* [Installation](https://github.com/dmuy/duDialog/wiki/Installation)
* [Options](https://github.com/dmuy/duDialog/wiki/Options)
  * [Configurations](https://github.com/dmuy/duDialog/wiki/Options#configurations)
    * [Callback Functions](https://github.com/dmuy/duDialog/wiki/Options#callback-functions)
* [Usage](https://github.com/dmuy/duDialog/wiki/Usage)
  * [Single select](https://github.com/dmuy/duDialog/wiki/Usage#single-select)
  * [Multiple select](https://github.com/dmuy/duDialog/wiki/Usage#multiple-select)
  * [Custom select item rendering](https://github.com/dmuy/duDialog/wiki/Usage#customize-rendering)
  * [Custom search](https://github.com/dmuy/duDialog/wiki/Usage#customize-search)
* [Usage (Vue)](https://github.com/dmuy/duDialog/wiki/Usage-(Vue))
  * [Nuxt](https://github.com/dmuy/duDialog/wiki/Usage-(Vue)#nuxt)

## TypeScript & modules
The library is written in TypeScript and ships its own type definitions.

```ts
import duDialog, { type DialogOptions } from '@dmuy/dialog'
import '@dmuy/dialog/dist/duDialog.css'

const options: DialogOptions = {
    buttons: duDialog.OK_CANCEL,   // or 'OK_CANCEL'
    okText: 'Discard',
    callbacks: {
        okClick(e) {
            this.setLoading(true)
            save().then(() => this.hide())
        }
    }
}

duDialog('Discard draft?', 'Your draft will be permanently deleted.', options)

duDialog('Select fruit', [{ id: 1, name: 'Apple' }, { id: 2, name: 'Mango' }], {
    selection: true,
    valueField: 'id',
    textField: 'name',
    callbacks: {
        itemSelect(e, item) {
            console.log(this.value, item)   // 2, { id: 2, name: 'Mango' }
        }
    }
})

// options for every dialog created afterwards
duDialog.defaults({ dark: 'auto', theme: 'teal' })
```

| Build | File |
| --- | --- |
| ES module (bundlers, `import`) | `dist/duDialog.mjs` |
| UMD (`<script>`, `require()`) | `dist/duDialog.js`, `dist/duDialog.min.js` |
| Vue 2 plugin | `@dmuy/dialog/vue-dialog` (adds `this.$duDialog`) |
| Vue 3 plugin | `@dmuy/dialog/vue3-dialog` (adds `this.$duDialog`, and exports `useDuDialog()` for `setup()`) |

Both Vue plugins accept default options: `app.use(duDialogPlugin, { dark: 'auto' })`.

## Theming
The dialog follows the Material 3 dialog. Built-in themes: `blue` (default), `red`, `green`, `teal`, `purple` (the Material 3 baseline palette) and `indigo`, chosen with the `theme` option.

Every theme has a dark variant, turned on with the `dark` option. `dark: 'auto'` follows the system setting (`prefers-color-scheme`), switching live while the dialog is shown.

The dialog's colors are CSS custom properties, so a theme can also be written in plain CSS:

```css
.du-dialog[data-theme='brand'] {
    --dlg-primary: #00639b;              /* buttons, radio buttons, checkboxes, progress */
    --dlg-on-primary: #fff;              /* check mark */
    --dlg-secondary-container: #cde5ff;  /* progress track */
    --dlg-surface: #eef1f6;              /* dialog */
    --dlg-surface-highest: #e2e2e9;      /* search field */
    --dlg-on-surface: #1a1c1e;           /* headline, list items */
    --dlg-on-surface-variant: #42474e;   /* supporting text */
    --dlg-outline-variant: #c2c7cf;      /* dividers */
    --dlg-scrim: rgba(0,0,0,.32);
}
```

Any property left out falls back to the Material 3 baseline palette, which `theme: null` also gives. Dark mode adds the `dlg--dark` class, so a theme's dark variant goes in a `.du-dialog[data-theme='brand'].dlg--dark` rule. The same properties can be set on a single dialog through its `id` option (`#my-dialog { --dlg-primary: ... }`). To derive a theme, light and dark, from a single color with Sass instead, edit `src/themes/_format.scss` and run `npm run build-theme`.

## Keyboard
Focus moves into the dialog when it opens (to the confirming button, or to the selected item) and back to where it was when it closes; Tab stays within the dialog. Escape runs the Cancel button, closes a dialog without buttons, and is ignored (with a pulse) by a dialog with only an OK button. In a search field that has text, Escape clears the text first.

## Upgrading from v1
* The dialog follows Material 3: 28px corners, a headline in sentence case, text buttons without uppercase (the default `okText` is now `OK`), 56px list items, a pill-shaped search field and dividers that appear when the content scrolls. Custom CSS written for v1 may need updating; colors are now the `--dlg-*` properties above.
* Dark mode sets the `dlg--dark` class instead of the `dark="true"` attribute, and selection dialogs the `dlg--selection` class instead of `selection="true"`. The title is an `<h2 class="dlg-title">` inside `.dlg-header`.
* The `okClick`, `cancelClick`, `yesClick` and `noClick` callbacks now receive the click event; v1 passed `undefined`.
* In single selection, `this.value` in `itemSelect` keeps the value's type (`2`, not `'2'`): v1 bound `this` to the radio input, whose value is always a string. `this` is now `{ value }` in single and multiple selection alike. `selectedValue` matches `2` and `'2'` alike, so values saved from v1 still preselect.
* A multiple selection dialog closes on OK without an `itemSelect` callback; v1 stayed open.
* Item text is shown as text, not HTML. Use `itemRender` to render HTML.
* Element ids and radio button names are unique per dialog. In v1, dialogs on the same page (or items whose values differed only by spaces) shared ids, so a label could toggle another dialog's item, and selecting in one single selection dialog cleared another's selection.
* `show()` works again after `hide()` on a dialog created without `init`; v1 showed nothing. Calling `hide()` twice no longer throws.
* `maxReached` is only called when the user reaches the maximum, not when a dialog opens with `maxSelect` items preselected.
* Search filters as you type, paste or clear (v1 only on key release), hides groups left without matches, and works on selection dialogs without a title (v1 threw).
* The pulse feedback (scrim click on a dialog that must be answered) scales the dialog only; v1 scaled the whole screen.
* Dialogs use the `blue` theme by default; `theme: 'purple'` (or `null`) gives the Material 3 baseline palette.
* New options: `dark: 'auto'`, `theme`, `searchPlaceholder`, and the `duDialog.defaults()` function. `buttons` also accepts the names `'NONE'`, `'DEFAULT'`, `'OK_CANCEL'` and `'YES_NO_CANCEL'`.
* Internet Explorer is no longer supported.

## Development
```sh
npm install
npm run typecheck
npm test
npm run build        # JS, type definitions and CSS
npm run build-theme  # custom theme from src/themes/_format.scss
```

## Screenshots
<img width="488" alt="Confirmation dialog" src="https://cdn.jsdelivr.net/gh/dmuy/duDialog@2.0.0/screenshots/confirm.png">
<img width="488" alt="Confirmation dialog (dark)" src="https://cdn.jsdelivr.net/gh/dmuy/duDialog@2.0.0/screenshots/confirm-dark.png">

<img width="320" alt="Single selection dialog with search" src="https://cdn.jsdelivr.net/gh/dmuy/duDialog@2.0.0/screenshots/single-select.png">
<img width="320" alt="Multiple selection dialog" src="https://cdn.jsdelivr.net/gh/dmuy/duDialog@2.0.0/screenshots/multiple-select.png">
<img width="320" alt="Multiple selection dialog (dark)" src="https://cdn.jsdelivr.net/gh/dmuy/duDialog@2.0.0/screenshots/multiple-select-dark.png">

<img width="381" alt="Dialog loading, with the Don't show again checkbox" src="https://cdn.jsdelivr.net/gh/dmuy/duDialog@2.0.0/screenshots/loading.png">
