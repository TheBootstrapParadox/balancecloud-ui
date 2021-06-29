import { Platform } from 'quasar'

const store = {
  state: {
    permission: 0
  },
  mutations: {
    SET_PERMISSION(state, permission) {
      state.permission = permission
    }
  },
  actions: {
    async getIdfaOrAaid() {
      let info = await cordova.plugins.idfa.getInfo()
      switch (info.trackingPermission) {
        case cordova.plugins.idfa.TRACKING_PERMISSION_NOT_DETERMINED:
          info.permission = "I have not yet been asked to let you use my idfa"
          break
        case cordova.plugins.idfa.TRACKING_PERMISSION_RESTRICTED:
          info.permission = "I have restricted your use of my idfa"
          break
        case cordova.plugins.idfa.TRACKING_PERMISSION_DENIED:
          info.permission = "I have denied your use of my idfa"
          break
        case cordova.plugins.idfa.TRACKING_PERMISSION_AUTHORIZED:
          info.permission = "I have allowed your use of my idfa"
          break
      }
      return info
    },

    readTrackingPermission({ commit }) {
      return new Promise((resolve,reject) => {
        cordova.plugins.idfa.getInfo()
        .then((info) => {
          if (!Platform.is.ios) {
            return resolve(info)
          }

          if (info.trackingPermission == cordova.plugins.idfa.TRACKING_PERMISSION_NOT_DETERMINED) {
            cordova.plugins.idfa.requestPermission()
            .then((result) => {
              commit("SET_PERMISSION", result)
              resolve(result)
            })
          } else {
            console.log(info)
            commit("SET_PERMISSION", info.trackingPermission)
            resolve(info.trackingPermission)
          }
        })
      })
    }
  },
  getters: {
    trackingPermission(state) {
      switch (state.permission) {
        case cordova.plugins.idfa.TRACKING_PERMISSION_AUTHORIZED:
          return true
          break
        default:
          return false
      }
    }
  },
}

export default store
