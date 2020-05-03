<template>
  <v-ons-dialog
    :visible="visible"
    @deviceBackButton="$emit('cancel', true)"
    @prehide="$emit('cancel', true)"
  >
    <v-ons-list>
      <v-ons-list-header>Filters</v-ons-list-header>
      <v-ons-list-item>
        <v-ons-list-item>
          <label
            class="center"
            :for="`switch-cleared`"
          >Show cleared</label>
          <div class="right">
            <v-ons-switch
              v-model="filters.showCleared"
              :input-id="`switch-cleared`"
            />
          </div>
        </v-ons-list-item>
      </v-ons-list-item>
    </v-ons-list>
    <div style="text-align:right;">
      <v-ons-button modifier="primary" @click="$emit('filter-changed', filters)">Apply</v-ons-button>
      <v-ons-button modifier="quiet" @click="$emit('cancel', true)">Cancel</v-ons-button>
    </div>
  </v-ons-dialog>
</template>

<script>
export default {
  name: 'TransactionsFilter',
  props: {
    visible: Boolean,
    filters: Object
  }
}
</script>

<style lang="scss">
</style>
