import duDialog from './duDialog.js'
import type { DialogOptions } from './types.js'

/** The parts of the Vue 2 constructor the plugin uses */
export interface Vue2Constructor {
    prototype: object
}

/**
 * Vue 2 plugin: adds `this.$duDialog`
 */
const plugin = {
    install(Vue: Vue2Constructor, options?: DialogOptions): void {
        if (options) duDialog.defaults(options)

        ;(Vue.prototype as { $duDialog: typeof duDialog }).$duDialog = duDialog
    }
}

export default plugin
