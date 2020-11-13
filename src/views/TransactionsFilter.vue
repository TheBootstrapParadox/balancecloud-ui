<template>
  <v-ons-dialog
    :visible="visible"
    @deviceBackButton="$emit('cancel', true)"
  >
    <v-ons-list class="tf">
      <v-ons-list-header>Filters</v-ons-list-header>
      <v-ons-list-item>
        <label
          class="left"
          :for="`days-back`"
          style="width: 50%;"
        >Days back</label>
        <div class="right">
          <v-ons-input
            class="align-right"
            type="number"
            modifier="transparent"
            v-model="filters.daysBack"
            :min="0"
            :max="365"
            :input-id="`days-back`"
          />
        </div>
      </v-ons-list-item>
      <v-ons-list-item>
        <label
          class="left"
          :for="`switch-cleared`"
        >Show cleared</label>
        <div class="right">
          <v-ons-switch
            v-model="filters.showCleared"
            :input-id="`switch-cleared`"
          />
        </div>
      </v-ons-list-item>
    </v-ons-list>
    <div style="text-align:right;">
      <v-ons-button modifier="primary" @click="$emit('filter-changed', filters)">
        Apply
      </v-ons-button>
      <v-ons-button modifier="quiet" @click="$emit('cancel', true)">
        Cancel
      </v-ons-button>
    </div>
  </v-ons-dialog>
</template>

<script>
import moment from "moment";
export default {
  name: 'TransactionsFilter',
  props: {
    visible: Boolean,
    filters: Object
  },
  watch: {
    'filters.daysBack': {
      handler (val) {
        this.filters.daysBack = Number(val)
      }
    }
  }
}
</script>

<style lang="scss">
.tf {

  ons-input.align-right {

    .text-input {
      text-align: right;
    }  
  }
}
</style>
