/**
 * CommonJS declarations: `require('@dmuy/dialog')` returns the `duDialog` function itself (UMD build)
 */
type Esm = typeof import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } })

declare const duDialog: Esm['default']

declare namespace duDialog {
    export type Dialog = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).Dialog
    export type ButtonName = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).ButtonName
    export type ButtonType = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).ButtonType
    export type DialogCallbacks = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).DialogCallbacks
    export type DialogConfig = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).DialogConfig
    export type DialogContent = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).DialogContent
    export type DialogOptions = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).DialogOptions
    export type SelectionContext = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).SelectionContext
    export type SelectionGroup = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).SelectionGroup
    export type SelectionItem = import('./types/duDialog.js', { with: { 'resolution-mode': 'import' } }).SelectionItem
}

export = duDialog
