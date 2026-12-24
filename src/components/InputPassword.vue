<script setup lang="ts">
import { ref, watch } from 'vue';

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
  <q-input
    v-model="inputValue"
    class="form-control"
    type="password"
    :placeholder="placeholder"
  >
    <template #append>
      <q-icon
        :name="passwordVisibility ? 'visibility_off' : 'visibility'"
        data-testid="toggle-password-visibility"
        class="cursor-pointer"
        size="xs"
        @click="emit('toggle-password')"
      />
    </template>
  </q-input>
</template>
