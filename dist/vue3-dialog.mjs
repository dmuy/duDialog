/*!Don't remove this!
 * duDialog v2.0.0 plugin
 * https://dmuy.github.io/duDialog/
 *
 * Author: Dionlee Uy
 * Email: dionleeuy@gmail.com
 */
import { inject } from 'vue';
import duDialog from './duDialog.mjs';

const duDialogKey = /* @__PURE__ */ Symbol("duDialog");
function useDuDialog() {
  return inject(duDialogKey, duDialog);
}
const plugin = {
  install(app, options) {
    if (options) duDialog.defaults(options);
    app.config.globalProperties.$duDialog = duDialog;
    app.provide(duDialogKey, duDialog);
    app.provide("duDialog", duDialog);
  }
};

export { plugin as default, duDialogKey, useDuDialog };
