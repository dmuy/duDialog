import type { ButtonType, DialogConfig, DialogContent, DialogOptions } from './types.js';
/**
 * Sets options applied to every dialog created afterwards
 * @param options Default options; `{}` resets them
 */
export declare function setDefaults(options: DialogOptions): void;
/**
 * A dialog: an alert or confirmation message, or a single or multiple selection list
 */
export declare class Dialog {
    /** Resolved configuration */
    readonly config: DialogConfig;
    /** Title, or `null` for none */
    readonly title: string | null;
    /** Message (HTML), or the items of a selection dialog */
    readonly content: DialogContent;
    /** Button set shown */
    readonly type: ButtonType;
    /** Root element (scrim); created when the dialog is first shown with `init: true` */
    dialog: HTMLDivElement | null;
    /** State of the "Don't show again" checkbox */
    optOut: boolean;
    /** Loading state, set by `setLoading()` */
    loadingState: boolean;
    /** Whether the Cancel button stays enabled while loading */
    loadingCancellable: boolean;
    private readonly uid;
    private readonly items;
    private wrapper;
    private body;
    private footer;
    private hideTimer;
    private pulseTimer;
    private returnFocus;
    private darkQuery;
    private readonly onSchemeChange;
    /**
     * @param title Title, or `null` for none
     * @param content Message (HTML), or the items of a selection dialog
     * @param options Dialog options
     */
    constructor(title: string | null, content: DialogContent, options?: DialogOptions);
    /** Whether the dialog is shown */
    get isOpen(): boolean;
    /**
     * Sets the loading state: shows a progress indicator and disables the action buttons
     * @param loading Loading state
     * @param cancellable Keep the Cancel button enabled
     */
    setLoading(loading: boolean, cancellable?: boolean): void;
    /** Shows the dialog */
    show(): void;
    /** Hides the dialog */
    hide(): void;
    private finishHide;
    private build;
    private buildLoader;
    private buildSearch;
    private buildFooter;
    private addItem;
    private onClick;
    private onChange;
    private onInput;
    private onKeydown;
    private get callbacks();
    private runAction;
    /** Single selection: an item was picked (or confirmed with OK) */
    private select;
    private confirmSingle;
    private confirmMultiple;
    /**
     * Disables the unchecked items once `maxSelect` items are checked
     * @param notify Call `maxReached` if the maximum was just reached
     */
    private enforceMax;
    /** Hides the items that don't match the keyword, and the groups left empty */
    private filter;
    private inputs;
    private valueOf;
    private textOf;
    private applyLoading;
    private applyDark;
    /** Follows system color scheme changes while shown (`dark: 'auto'`) */
    private watchScheme;
    /** Shows dividers above and below the content when it scrolls */
    private updateDividers;
    /** Single selection: scrolls the selected item into view */
    private scrollToSelected;
    private focusInitial;
    /** Keeps Tab and Shift+Tab within the dialog */
    private trapFocus;
    /** Briefly scales the dialog: feedback that it can't be dismissed that way */
    private pulse;
}
