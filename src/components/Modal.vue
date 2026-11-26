<script setup>
import { ref, watch, nextTick } from 'vue';
import { dialog, closeDialog } from '../lib/dialog.js';

const input = ref(null);
const busy = ref(false);

watch(() => dialog.open, async (open) => {
  if (open) { await nextTick(); input.value && input.value.focus(); }
});

async function ok() {
  if (dialog.kind === 'prompt') {
    if (!dialog.value) { dialog.error = 'Saisis une valeur'; return; }
    if (dialog.validate) {
      busy.value = true;
      const err = await dialog.validate(dialog.value);
      busy.value = false;
      if (err) { dialog.error = err; return; }
    }
    closeDialog(dialog.value);
  } else closeDialog(true);
}
function cancel() { closeDialog(dialog.kind === 'prompt' ? null : false); }
</script>

<template>
  <Teleport to="body">
    <div v-if="dialog.open" class="overlay" @keydown.esc="cancel" @click.self="cancel">
      <form class="card dlg pop" @submit.prevent="ok">
        <span class="tag pink">{{ dialog.title }}</span>
        <p class="dlg-msg">{{ dialog.message }}</p>
        <input v-if="dialog.kind === 'prompt'" ref="input" v-model="dialog.value" class="dlg-input"
               :type="dialog.password ? 'password' : 'text'" autocomplete="off" spellcheck="false" @input="dialog.error = ''" />
        <p v-if="dialog.error" class="dlg-err">✶ {{ dialog.error }}</p>
        <div class="dlg-actions">
          <button type="button" class="btn ghost" @click="cancel">Annuler</button>
          <button type="submit" class="btn" :disabled="busy">{{ busy ? '…' : dialog.confirmLabel }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
