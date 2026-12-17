import { inject, type App, type InjectionKey } from 'vue'
import duDialog from './duDialog.js'
import type { DialogOptions } from './types.js'

/** Injection key of `duDialog`; injecting the string `'duDialog'` works too */
export const duDialogKey: InjectionKey<typeof duDialog> = Symbol('duDialog')

/**
 * Returns `duDialog` in `setup()`
 */
export function useDuDialog(): typeof duDialog {
    return inject(duDialogKey, duDialog)
}

/**
 * Vue 3 plugin: adds `this.$duDialog` and provides `duDialog`
 */
const plugin = {
    install(app: App, options?: DialogOptions): void {
        if (options) duDialog.defaults(options)

        app.config.globalProperties.$duDialog = duDialog
        app.provide(duDialogKey, duDialog)
        app.provide('duDialog', duDialog)
    }
}

declare module 'vue' {
    interface ComponentCustomProperties {
        $duDialog: typeof duDialog
    }
}

export default plugin
