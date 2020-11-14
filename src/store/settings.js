import api from '@/api'
import Storage from '@/utils/storage'

const store = {
  state: {
    settings: {}
  },
  mutations: {
    SAVE_SETTING(state, { key, value }) {
      console.log(JSON.parse(JSON.stringify(state.settings)), key, value)
      state.settings[key] = value
      Storage.setJSON('settings',state.settings)

      // Handler for Currency Symbol
      if (key == 'currency') {
        window.currencySymbol = value
      }
    }
  },
  actions: {
    async fetchSettings({ commit }, force) {
      let data
      force = !!force
      if (!force && Storage.has('settings')) {
        data = Storage.getJSON('settings')
      } else {
        const response = await api.get('/settings')
        data = response.data
      }
      for (let v in data) {
        let setting = {
          key: v,
          value: data[v]
        }
        commit('SAVE_SETTING', setting)
      }
      return data
    }
  },
  getters: {},
}

export default store
