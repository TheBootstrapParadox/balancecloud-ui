<template>
  <q-item v-if="!children"
    clickable
    v-ripple
    :to="link"
  >
    <q-item-section
      v-if="icon"
      avatar
    >
      <q-icon :name="icon" />
    </q-item-section>

    <q-item-section>
      <q-item-label :lines="1">{{ title }}</q-item-label>
      <q-item-label v-if="caption" caption>
        {{ caption }}
      </q-item-label>
    </q-item-section>
  </q-item>
  
  <q-expansion-item v-else
    default-opened
    :to="link"
    :icon="icon"
    :label="title"
    :caption="caption"
  >
    <q-list dense>
      <navigation-link
        v-for="(link,idx) in children"
        :key="idx"
        v-bind="link"
      />
    </q-list>
  </q-expansion-item>
</template>

<script>
export default {
  name: 'NavigationLink',
  components: {
    NavigationLink: () => import('src/components/NavigationLink')
  },
  computed: {
    console() {
      return console
    }
  },
  props: {
    title: {
      type: String,
      required: true
    },

    caption: {
      type: String,
      default: ''
    },

    link: {
      type: String,
      default: '#'
    },

    icon: {
      type: String,
      default: ''
    },

    children: {
      type: Array,
      default: null
    }
  }
}
</script>
