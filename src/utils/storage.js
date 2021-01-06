export default {
  has(prop) {
    return localStorage.hasOwnProperty(prop)
  },
  get(prop) {
    if (prop) {
      return localStorage.getItem(prop)
    } else {
      return localStorage
    }
  },
  getJSON(prop) {
    const val = localStorage.getItem(prop)
    try {
      return JSON.parse(val)
    } catch(e) {
      console.warn(`Storage.${prop} not JSON`)
      return val
    }
  },
  set(prop, value) {
    return localStorage.setItem(prop, value)
  },
  save(prop, value) {
    return localStorage.setItem(prop, value)
  },
  setJSON(prop, value) {
    return localStorage.setItem(prop, JSON.stringify(value))
  },
  saveJSON(prop, value) {
    return localStorage.setItem(prop, JSON.stringify(value))
  },
  delete(prop) {
    return localStorage.removeItem(prop)
  }
}
