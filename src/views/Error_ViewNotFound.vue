<script setup lang="ts">
import { useRouter } from 'vue-router';
import AppButton from 'src/components/ui/AppButton.vue';

const $router = useRouter();
</script>

<template>
  <div class="not-found">
    <Transition appear name="rise">
      <div>
        <div class="not-found__title">Error</div>

        <div class="not-found__subtitle">View Not Found</div>
        <div class="not-found__hint">
          Oops. How did you even get here?
        </div>

        <AppButton
          class="not-found__reload"
          color="white"
          label="Reload"
          @click="$router.push('/')"
        />
      </div>
    </Transition>
  </div>
</template>
