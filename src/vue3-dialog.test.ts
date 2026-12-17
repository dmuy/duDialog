import { afterEach, describe, expect, it } from 'vitest'
import { createApp, defineComponent, getCurrentInstance, h, inject } from 'vue'
import plugin, { duDialogKey, useDuDialog } from './vue3-dialog.js'
import duDialog from './duDialog.js'

afterEach(() => {
    document.body.innerHTML = ''
    duDialog.defaults({})
})

describe('Vue 3 plugin', () => {
    it('adds $duDialog, provides duDialog and applies the plugin options', () => {
        const seen: unknown[] = []
        const root = document.createElement('div')

        document.body.appendChild(root)

        createApp(defineComponent({
            setup() {
                const proxy = getCurrentInstance()?.proxy

                seen.push(proxy?.$duDialog, inject('duDialog'), inject(duDialogKey), useDuDialog())

                return () => h('div')
            }
        })).use(plugin, { okText: 'Fine' }).mount(root)

        expect(seen).toEqual([duDialog, duDialog, duDialog, duDialog])

        const dlg = duDialog('Title', 'Message')

        expect(dlg.dialog?.querySelector('.ok-action')?.textContent).toBe('Fine')
    })
})
