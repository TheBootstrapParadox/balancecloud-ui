<template>
    <!-- Skeleton -->
    <q-list bordered separator>
    <q-item
      v-for="idx in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]"
      :key="idx"
      class="q-py-md"
    >
      <q-item-section>
        <q-item-label :lines="1" class="text-body1">
          <q-skeleton type="text" />
        </q-item-label>
        <q-item-label caption>
          <q-skeleton type="text" />
        </q-item-label>
      </q-item-section>
    </q-item>
  </q-list>
  <!--/Skeleton -->
</template>

<script>
export default {
  props: {
    length: {
      type: Number,
      default: 5
    }
  },
  computed: {
    list: () => new Array(this.length)
  }
};
</script>
