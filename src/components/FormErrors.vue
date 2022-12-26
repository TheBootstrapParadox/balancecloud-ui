<template>
  <div class="errors">
    <div
      v-for="(error,idx) in errors"
      :key="idx"
    >
      {{ error }}
    </div>
</div>
</template>

<script>
export default {
  name: 'FormErrors',
  components: {},
  props: {
    errors: {
      type: Array,
      default: () => [],
    },
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {},
  methods: {},
};
</script>

<style lang="scss">
.errors {
  padding:0.25rem 1rem;
  border: 1px solid #f92122;
  color: #f92212;
  font-size:0.875rem;
}
</style>
