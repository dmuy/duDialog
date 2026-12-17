import type { DialogConfig } from './types.js';
/** Action button sets */
export declare const BUTTONS: Readonly<{
    /** No buttons */
    readonly NONE: 0;
    /** OK button only */
    readonly DEFAULT: 1;
    /** OK and Cancel buttons */
    readonly OK_CANCEL: 2;
    /** Yes, No and Cancel buttons */
    readonly YES_NO_CANCEL: 3;
}>;
/** Default configuration */
export declare const DEFAULTS: Readonly<DialogConfig>;
/** Duration of the hide transition (ms); matches the stylesheet */
export declare const HIDE_DURATION = 200;
