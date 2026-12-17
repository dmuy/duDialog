import { Dialog, setDefaults } from './dialog.js'
import { BUTTONS } from './vars.js'
import type { DialogContent, DialogOptions } from './types.js'

export { Dialog } from './dialog.js'
export { BUTTONS } from './vars.js'
export type {
    ButtonName,
    ButtonType,
    DialogCallbacks,
    DialogConfig,
    DialogContent,
    DialogOptions,
    SelectionContext,
    SelectionGroup,
    SelectionItem
} from './types.js'

/**
 * Creates a dialog; it is shown right away unless `init` is set
 * @param title Title, or `null` for none
 * @param content Message (HTML), or the items of a selection dialog
 * @param options Dialog options
 */
function duDialog(title: string | null, content: DialogContent, options?: DialogOptions): Dialog {
    return new Dialog(title, content, options)
}

namespace duDialog {
    /** No buttons */
    export const NONE = BUTTONS.NONE
    /** OK button only */
    export const DEFAULT = BUTTONS.DEFAULT
    /** OK and Cancel buttons */
    export const OK_CANCEL = BUTTONS.OK_CANCEL
    /** Yes, No and Cancel buttons */
    export const YES_NO_CANCEL = BUTTONS.YES_NO_CANCEL
    /**
     * Sets options applied to every dialog created afterwards
     * @param options Default options; `{}` resets them
     */
    export const defaults = setDefaults
}

export default duDialog
