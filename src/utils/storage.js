import { LocalStorage } from 'quasar'

export default {
  has(prop) {
    return LocalStorage.has(prop)
  },
  get(prop) {
    if (prop) {
      return LocalStorage.getItem(prop)
    } else {
      return LocalStorage.getAll()
    }
  },
  getJSON(prop) {
    const val = LocalStorage.getItem(prop)
    try {
      if (typeof val == 'string') return JSON.parse(val)
      else return val
    } catch(e) {
      console.warn(`Storage.${prop} not JSON`)
      return val
    }
  },
  set(prop, value) {
    return LocalStorage.set(prop, value)
  },
  setJSON(prop, value) {
    return LocalStorage.set(prop, value)
  },
  remove(prop) {
    return LocalStorage.remove(prop)
  }
}
