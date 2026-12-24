<script setup lang="ts">
import { ref, watch } from 'vue';
import PInputText from 'primevue/inputtext';

defineOptions({ inheritAttrs: false });

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'toggle-password': [];
}>();

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
    passwordVisibility?: boolean;
  }>(),
  {
    placeholder: 'Enter password',
    passwordvisibility: false
  }
);

const inputValue = ref(props.modelValue);

watch(
  () => inputValue.value,
  () => {
    emit('update:modelValue', inputValue.value);
  }
);
</script>

<template>
  <div class="field form-control">
    <div class="field__control">
      <PInputText
        v-model="inputValue"
        class="field__input"
        type="password"
        :placeholder="placeholder"
        v-bind="{ ...$attrs, class: undefined, dense: undefined }"
      />
      <span
        class="material-icons icon field__eye"
        data-testid="toggle-password-visibility"
        @click="emit('toggle-password')"
      >{{ passwordVisibility ? 'visibility_off' : 'visibility' }}</span>
    </div>
  </div>
</template>
