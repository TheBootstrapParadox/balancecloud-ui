/* eslint-disable import/extensions */
/* eslint-disable no-unused-vars, @typescript-eslint/no-unused-vars, no-shadow */
import Vue from 'vue';
import messages from './utils/messages';

declare module 'vue/types/vue' {
  interface Vue {
    $messages: typeof messages;
  }
}
