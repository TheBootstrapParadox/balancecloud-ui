<script setup lang="ts">
type NavigationLinkProps = {
    title: string,
    caption?: string,
    link?: string,
    icon?: string,
    children?: NavigationLinkProps[],
    badge?: boolean
  }

withDefaults(defineProps<NavigationLinkProps>(), {
  caption: '',
  link: '#',
  icon: '',
  children: null,
  badge: false
});
</script>

<template>
  <q-item
    v-if="!children"
    v-ripple
    clickable
    :to="link"
  >
    <q-item-section
      v-if="icon"
      avatar
    >
      <q-icon :name="icon" />
    </q-item-section>

    <q-item-section>
      <q-item-label :lines="1">
        {{ title }}
        <q-badge v-if="badge" color="red" rounded style="left: 10px; right: 100%" />
      </q-item-label>
      <q-item-label v-if="caption" caption>
        {{ caption }}
      </q-item-label>
    </q-item-section>
  </q-item>

  <q-expansion-item
    v-else
    default-opened
    :to="link"
    :icon="icon"
    :label="title"
    :caption="caption"
  >
    <q-list dense>
      <navigation-link
        v-for="(linkItem,idx) in children"
        :key="idx"
        v-bind="linkItem"
      />
    </q-list>
  </q-expansion-item>
</template>
