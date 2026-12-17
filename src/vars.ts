import type { ButtonName, ButtonType, DialogConfig } from './types.js'

/** Action button sets */
export const BUTTONS = Object.freeze({
    /** No buttons */
    NONE: 0,
    /** OK button only */
    DEFAULT: 1,
    /** OK and Cancel buttons */
    OK_CANCEL: 2,
    /** Yes, No and Cancel buttons */
    YES_NO_CANCEL: 3
} as const) satisfies Readonly<Record<ButtonName, ButtonType>>

/** Default configuration */
export const DEFAULTS: Readonly<DialogConfig> = Object.freeze({
    id: null,
    init: false,
    dark: false,
    theme: 'blue',
    buttons: BUTTONS.DEFAULT,
    hideOnAction: false,
    optOutCb: false,
    optOutText: 'Don\'t show again',
    okText: 'OK',
    yesText: 'Yes',
    noText: 'No',
    cancelText: 'Cancel',
    selection: false,
    confirmSelect: false,
    multiple: false,
    minSelect: 1,
    maxSelect: null,
    allowSearch: false,
    searchPlaceholder: 'Search',
    selectedValue: null,
    valueField: 'value',
    textField: 'item',
    callbacks: null
})

/** Duration of the hide transition (ms); matches the stylesheet */
export const HIDE_DURATION = 200
