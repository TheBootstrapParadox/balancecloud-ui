<script setup lang="ts">
// Draws the dialogs opened through src/ui/dialog.
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import { dialogs, closeDialog } from 'src/ui/dialog';
import AppButton from './AppButton.vue';
</script>

<template>
  <Dialog
    v-for="entry in dialogs"
    :key="entry.id"
    :visible="true"
    class="app-dialog"
    modal
    :closable="false"
    :draggable="false"
    :header="entry.options.title"
    :dismissable-mask="!entry.options.persistent"
    :close-on-escape="!entry.options.persistent"
    @update:visible="closeDialog(entry.id, false)"
  >
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="entry.options.html" class="app-dialog__message" v-html="entry.options.message" />
    <div v-else class="app-dialog__message">{{ entry.options.message }}</div>
    <div v-if="entry.options.prompt" class="field">
      <div class="field__control">
        <InputText
          v-model="entry.model"
          class="field__input"
          :type="entry.options.prompt.type"
          aria-label="Answer"
          autofocus
          @keyup.enter="closeDialog(entry.id, true)"
        />
      </div>
    </div>
    <template #footer>
      <AppButton v-if="entry.options.cancel" flat color="primary" :label="entry.options.cancelLabel ?? 'Cancel'" @click="closeDialog(entry.id, false)" />
      <AppButton flat color="primary" :label="entry.options.okLabel ?? 'OK'" :autofocus="!entry.options.prompt" @click="closeDialog(entry.id, true)" />
    </template>
  </Dialog>
</template>
