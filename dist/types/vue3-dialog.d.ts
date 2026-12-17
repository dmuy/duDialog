import { type App, type InjectionKey } from 'vue';
import duDialog from './duDialog.js';
import type { DialogOptions } from './types.js';
/** Injection key of `duDialog`; injecting the string `'duDialog'` works too */
export declare const duDialogKey: InjectionKey<typeof duDialog>;
/**
 * Returns `duDialog` in `setup()`
 */
export declare function useDuDialog(): typeof duDialog;
/**
 * Vue 3 plugin: adds `this.$duDialog` and provides `duDialog`
 */
declare const plugin: {
    install(app: App, options?: DialogOptions): void;
};
declare module 'vue' {
    interface ComponentCustomProperties {
        $duDialog: typeof duDialog;
    }
}
export default plugin;
