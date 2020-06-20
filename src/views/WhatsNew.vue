<template>
  <div class="page__content whats-new">
    <v-ons-list>
      <v-ons-list-header>
        What's new?
      </v-ons-list-header>
      <v-ons-list-item v-html="newStuff" />
    </v-ons-list>
  </div>
</template>
<script>
import MarkdownIt from "markdown-it";
import api from '@/api'
import moment from 'moment'

export default {
  name: "WhatsNew",
  data() {
    return {
      newStuff: ""
    };
  },
  created(){},
  async mounted(){
    let md = new MarkdownIt
    console.log(MarkdownIt)
    const response = await api.get('/new')
    console.log(response)
    this.newStuff = md.render("# This is just a test.")
  },
  methods:{}
}
</script>
