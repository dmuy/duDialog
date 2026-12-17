/*!Don't remove this!
 * duDialog v2.0.0 plugin
 * https://dmuy.github.io/duDialog/
 *
 * Author: Dionlee Uy
 * Email: dionleeuy@gmail.com
 */
import duDialog from './duDialog.mjs';

const plugin = {
  install(Vue, options) {
    if (options) duDialog.defaults(options);
    Vue.prototype.$duDialog = duDialog;
  }
};

export { plugin as default };
