<template>
  <v-ons-dialog
    :visible="visible"
    class="tf"
    @deviceBackButton="$emit('cancel', true)"
  >
    <v-ons-list>
      <v-ons-list-header>Filters</v-ons-list-header>
      <v-ons-list-item>
        <div class="center">
          Days Back: {{ filters.daysBack ? filters.daysBack : 'none' }} <br />
          <v-ons-range
            type="number"
            modifier="transparent"
            v-model="filters.daysBack"
            :min="0"
            :max="365"
            style="width: 100%;"
            :input-id="`days-back`"
          />
          <br />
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
      <v-ons-list-item>
        <label
          class="left"
          :for="`switch-future`"
        >Show future</label>
        <div class="right">
          <v-ons-switch
            v-model="filters.showFuture"
            :input-id="`switch-future`"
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
  
  div.dialog {
    min-width:80%;
  }

  label.left {
    width: 50%;
  }

  ons-input.align-right {

    .text-input {
      text-align: right;
    }  
  }
}
</style>
