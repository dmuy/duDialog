import type { Dialog } from './dialog.js';
/** Action button sets, as numbers (`duDialog.OK_CANCEL`) or names (`'OK_CANCEL'`) */
export type ButtonType = 0 | 1 | 2 | 3;
export type ButtonName = 'NONE' | 'DEFAULT' | 'OK_CANCEL' | 'YES_NO_CANCEL';
/**
 * A selection item: a string, or an object whose value and text are read
 * from the `valueField` and `textField` options
 */
export type SelectionItem = string | number | {
    [key: string]: any;
};
/** A titled group of selection items */
export interface SelectionGroup {
    group: string;
    items: SelectionItem[];
}
/** `this` of the `itemSelect` callback: the selected value (single) or values (multiple) */
export interface SelectionContext {
    value: unknown;
}
/** Dialog callbacks; except for `itemSelect`, `this` is the dialog */
export interface DialogCallbacks {
    /** OK button clicked (not in selection dialogs, which call `itemSelect`) */
    okClick?: (this: Dialog, e: MouseEvent) => void;
    /** Cancel button clicked */
    cancelClick?: (this: Dialog, e: MouseEvent) => void;
    /** Yes button clicked */
    yesClick?: (this: Dialog, e: MouseEvent) => void;
    /** No button clicked */
    noClick?: (this: Dialog, e: MouseEvent) => void;
    /**
     * Item selected. `item` is the selected item, or the array of selected items in multiple selection;
     * `this.value` is its value, or the array of values
     */
    itemSelect?: (this: SelectionContext, e: Event, item: SelectionItem | SelectionItem[]) => void;
    /** Custom search: return true if `item` matches `keyword` */
    onSearch?: (this: Dialog, item: SelectionItem, keyword: string) => boolean;
    /** Custom item rendering: returns the HTML of the item's label */
    itemRender?: (this: Dialog, item: SelectionItem) => string;
    /** OK clicked with fewer than `minSelect` items selected */
    minRequired?: (this: Dialog, min: number) => void;
    /** `maxSelect` items are selected */
    maxReached?: (this: Dialog, max: number) => void;
    /** "Don't show again" checkbox toggled */
    optOutChanged?: (this: Dialog, optOut: boolean) => void;
}
/** Dialog options */
export interface DialogOptions {
    /** id attribute of the dialog container (for styling a specific dialog) */
    id?: string | null;
    /** Initialize only: build and show the dialog on `show()` */
    init?: boolean;
    /** Dark mode; `'auto'` follows the system color scheme */
    dark?: boolean | 'auto';
    /** Color theme (`data-theme`): `'blue'` (default), `'red'`, `'green'`, `'teal'`, `'purple'`, `'indigo'` or a custom one; `null` for the Material 3 baseline palette */
    theme?: string | null;
    /** Action buttons */
    buttons?: ButtonType | ButtonName;
    /** Hide the dialog after an action button's callback has run */
    hideOnAction?: boolean;
    /** Show a "Don't show again" checkbox */
    optOutCb?: boolean;
    /** Label of the opt-out checkbox */
    optOutText?: string;
    /** Text of the OK button */
    okText?: string;
    /** Text of the Yes button */
    yesText?: string;
    /** Text of the No button */
    noText?: string;
    /** Text of the Cancel button */
    cancelText?: string;
    /** Selection dialog: `content` is an array of items */
    selection?: boolean;
    /** Single selection: confirm the selection with OK and Cancel buttons */
    confirmSelect?: boolean;
    /** Multiple selection */
    multiple?: boolean;
    /** Minimum number of selected items (multiple selection) */
    minSelect?: number;
    /** Maximum number of selected items (multiple selection) */
    maxSelect?: number | null;
    /** Show a search field (selection dialogs) */
    allowSearch?: boolean;
    /** Placeholder of the search field */
    searchPlaceholder?: string;
    /** Selected value, or array of values in multiple selection */
    selectedValue?: unknown;
    /** Property holding an object item's value */
    valueField?: string;
    /** Property holding an object item's text */
    textField?: string;
    /** Callbacks */
    callbacks?: DialogCallbacks | null;
}
/** Resolved dialog configuration */
export interface DialogConfig extends Required<Omit<DialogOptions, 'buttons'>> {
    buttons: ButtonType;
}
/** Dialog content: a message (HTML) or the items of a selection dialog */
export type DialogContent = string | (SelectionItem | SelectionGroup)[];
