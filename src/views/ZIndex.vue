<script setup lang="ts">
import { nextTick, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/authStore';

const authStore = useAuthStore();
const $router = useRouter();

onMounted(() => {
  nextTick(() => {
    $router.push(authStore.isAuthenticated ? '/app/accounts' : '/signin');
  });
});
</script>

<template>
  <section />
</template>
