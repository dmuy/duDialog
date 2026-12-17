import { Dialog, setDefaults } from './dialog.js';
import type { DialogContent, DialogOptions } from './types.js';
export { Dialog } from './dialog.js';
export { BUTTONS } from './vars.js';
export type { ButtonName, ButtonType, DialogCallbacks, DialogConfig, DialogContent, DialogOptions, SelectionContext, SelectionGroup, SelectionItem } from './types.js';
/**
 * Creates a dialog; it is shown right away unless `init` is set
 * @param title Title, or `null` for none
 * @param content Message (HTML), or the items of a selection dialog
 * @param options Dialog options
 */
declare function duDialog(title: string | null, content: DialogContent, options?: DialogOptions): Dialog;
declare namespace duDialog {
    /** No buttons */
    const NONE: 0;
    /** OK button only */
    const DEFAULT: 1;
    /** OK and Cancel buttons */
    const OK_CANCEL: 2;
    /** Yes, No and Cancel buttons */
    const YES_NO_CANCEL: 3;
    /**
     * Sets options applied to every dialog created afterwards
     * @param options Default options; `{}` resets them
     */
    const defaults: typeof setDefaults;
}
export default duDialog;
