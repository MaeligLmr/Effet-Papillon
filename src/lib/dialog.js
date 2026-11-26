// Popups internes (remplacent alert / confirm / prompt du navigateur)
import { reactive } from 'vue';

export const dialog = reactive({
  open: false, kind: 'confirm', title: '', message: '', value: '', error: '',
  password: false, confirmLabel: 'OK', validate: null, _resolve: null,
});

function show(opts) {
  return new Promise((resolve) => {
    Object.assign(dialog, { open: true, error: '', value: '', password: false, validate: null, ...opts, _resolve: resolve });
  });
}

export const confirmDialog = (message, { title = 'Confirmer', confirmLabel = 'Oui' } = {}) =>
  show({ kind: 'confirm', message, title, confirmLabel });

// validate(valeur) → '' si OK, sinon message d'erreur affiché dans la popup
export const promptDialog = (message, { title = 'Clé admin', password = true, confirmLabel = 'Entrer', validate = null } = {}) =>
  show({ kind: 'prompt', message, title, password, confirmLabel, validate });

export function closeDialog(result) {
  dialog.open = false;
  if (dialog._resolve) dialog._resolve(result);
}
