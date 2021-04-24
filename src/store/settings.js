import api from 'src/api/index'
import Storage from 'src/utils/storage'

const store = {
  state: {
    settings: {}
  },
  mutations: {
    SAVE_SETTING(state, { key, value }) {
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
        let datavalue
        switch (v) {
          case 'showFuture':
            datavalue = Boolean(Number(data[v]))
            break;
          default:
            datavalue = data[v]
            break;
        }
        const setting = {
          key: v,
          value: datavalue
        }
        commit('SAVE_SETTING', setting)
      }
      return data
    },

    async saveSetting({ commit }, { key, value }) {
      const response = await api.post(`/settings/${key}`, {
        value
      })
      const data = response.data
      commit('SAVE_SETTING', { key, value })
    },
  },
  getters: {
    settings: (state) => state.settings,
    setting: (state) => (index) => state.settings[index],
    defaultAccount: (state) => state.settings.defaultAccount
  },
}

export default store
