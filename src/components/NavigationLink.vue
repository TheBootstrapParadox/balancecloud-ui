<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import AppIcon from './ui/AppIcon.vue';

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

const expanded = ref(true);
</script>

<template>
  <div v-if="children" class="expansion">
    <RouterLink v-ripple class="item item--clickable" :to="link">
      <div v-if="icon" class="item__section item__section--avatar">
        <AppIcon :name="icon" />
      </div>
      <div class="item__section">
        <div class="item__label">{{ title }}</div>
        <div v-if="caption" class="item__label item__label--caption">{{ caption }}</div>
      </div>
      <button
        type="button"
        class="icon-button"
        :aria-expanded="expanded"
        :aria-label="`${expanded ? 'Collapse' : 'Expand'} ${title}`"
        @click.prevent.stop="expanded = !expanded"
      >
        <AppIcon :name="expanded ? 'keyboard_arrow_up' : 'keyboard_arrow_down'" />
      </button>
    </RouterLink>
    <div v-show="expanded" class="list">
      <navigation-link
        v-for="(linkItem,idx) in children"
        :key="idx"
        v-bind="linkItem"
      />
    </div>
  </div>

  <RouterLink v-else v-ripple class="item item--clickable" :to="link">
    <div v-if="icon" class="item__section item__section--avatar">
      <AppIcon :name="icon" />
    </div>

    <div class="item__section">
      <div class="item__label item__label--line">
        {{ title }}
        <span v-if="badge" class="badge" />
      </div>
      <div v-if="caption" class="item__label item__label--caption">
        {{ caption }}
      </div>
    </div>
  </RouterLink>
</template>
