/**
 * new-component.js
 * A Node script
 */
const fs = require('fs');

const createNewComponent = (componentPath) => {
  // const componentName = componentPath.split('/')[componentPath.split('/').length - 1];
  // eslint-disable-next-line no-use-before-define
  writeFile(`./src/${componentPath}.vue`, `<template>
</template>

<script setup>
import { ref, reactive, provide, inject, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useStore } from 'vuex';
import { useRouter, useRoute } from 'vue-router';
import { useQuasar } from 'quasar';


// TYPE DEFINITIONS

// INJECTIONS
const $store = useStore();
const $router = useRouter();
const $route = useRoute();
const $q = useQuasar();

// PROPS / EMITS

// VM VARIABLES

// EVENT HANDLERS

// OTHER FUNCTIONS

// INITIALIZATION / LIFECYCLE HOOKS

</script>

<style lang="scss">
</style>`)
    .then(() => {
      console.log('\nOperation completed'.green);
    });
};

const writeFile = (path, data) => new Promise((resolve, reject) => {
  try {
    fs.writeFileSync(path, data);
    resolve(path);
  } catch (e) {
    console.log(`Error writing ${path}`.red);
    reject(path);
  }
});

const run = () => {
  const componentPath = process.argv[2];
  if (!componentPath) {
    console.log('Please supply file path'.red.underline);
    console.log(`${'Example:'.underline} ${process.argv0} ${process.argv[1]} new-component views/custom/ComponentName`);
  } else {
    createNewComponent (componentPath);
    console.log('\n');
  }
};

run();
