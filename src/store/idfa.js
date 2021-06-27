import { Platform } from 'quasar'

const store = {
  state: {},
  mutations: {},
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

    readTrackingPermission() {
      return new Promise((resolve,reject) => {
        cordova.plugins.idfa.getInfo()
        .then((info) => {
          if (!Platform.is.ios) {
            return resolve(info)
          }

          if (info.trackingPermission == cordova.plugins.idfa.TRACKING_PERMISSION_NOT_DETERMINED) {
            cordova.plugins.idfa.requestPermission()
            .then((result) => {
              resolve(result)
            })
          }
        })
      })
    }
  },
  getters: {},
}

export default store
