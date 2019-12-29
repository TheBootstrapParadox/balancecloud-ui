/**
 * new-component.js
 * A Node script
 */
const fs = require('fs');
const path = require('path');
const colors = require('colors');

const createNewComponent = (componentPath) => {
  const componentName = componentPath.split('/')[componentPath.split('/').length-1]
  writeFile(`./src/${componentPath}.vue`, `<template>
</template>

<script>
export default {
  name: '${componentName}',
  components: {},
  props: {},
  data() {
    return {}
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
</style>`
  )
  .then(() => {
    console.log(`\nOperation completed`.green);
  })
};

const writeFile = (path, data) => {
  return new Promise((resolve, reject) => {
    try {
      fs.writeFileSync(path,data)
      resolve(path)
    } catch (e) {
      console.log(`Error writing ${path}`.red)
      reject(path)
    }

  })
}

const run = () => {
  let componentPath = process.argv[2];
  if (!componentPath) {
    console.log("Please supply file path".red.underline)
    console.log("Example:".underline + ` ${process.argv0} ${process.argv[1]} new-component views/custom/ComponentName`)
  } else {
    createNewComponent (componentPath);
    console.log("\n")
  }
}

run();
