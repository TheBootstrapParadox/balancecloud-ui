<script setup lang="ts">
import { nextTick, onMounted } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';

const $store = useStore();
const $router = useRouter();

onMounted(() => {
  nextTick(() => {
    $router.push($store.getters.isAuthenticated ? '/app/accounts' : '/signin');
  });
});
</script>

<template>
  <section />
</template>
