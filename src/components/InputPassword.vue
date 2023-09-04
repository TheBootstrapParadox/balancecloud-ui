<script setup lang="ts">
import { ref, computed, watch } from 'vue';

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>();

const props = withDefaults(
  defineProps<{
    modelValue: string,
    placeholder?: string,
  }>(),
  {
    placeholder: 'Enter password'
  }
);

const isInputShown = ref(false);
const inputValue = ref(props.modelValue);
const type = computed(() => (isInputShown.value ? 'text' : 'password'));
watch(() => inputValue.value, () => {
  emit('update:modelValue', inputValue.value);
});
</script>

<template>
    <q-input
      v-model="inputValue"
      class="form-control"
      :type="type"
      :placeholder="placeholder"
    >
      <template #append>
        <q-icon
          :name="isInputShown ? 'visibility' : 'visibility_off'"
          class="cursor-pointer"
          @click="isInputShown = !isInputShown"
        />
      </template>
    </q-input>
</template>
