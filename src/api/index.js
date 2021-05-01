import axios from 'axios'
import { LoadingBar } from 'quasar'
import store from 'src/store'
import Router from 'src/router'

const service = axios.create({
  baseURL: `${process.env.API_HOST}${process.env.API_URL}`,
  timeout: 20000,
  // timeout: 40, // for testing only - do not push this to production!
})

service.interceptors.request.use(
  (config) => {
    const token = store.getters.token
    if(token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    config.headers['Accept'] = 'application/json'
    config.headers['Content-Type'] = 'application/json'
    return config
  }, error => {
    Promise.reject(error)
  }
)

service.interceptors.request.use((request) => {
  LoadingBar.start()
  return request
})

service.interceptors.response.use(
  (response) => {
    LoadingBar.stop()
    return response
  }, (error) => {
    LoadingBar.stop()
    window.latestApiError = error
    if (error.message.startsWith('timeout')) {
      $ons.notification.alert({
        message: `An unexpected network error has occurred.`,
        title: `Uh oh!`
      })
      throw(`An unexpected network error has occurred.`)
    } else if (error.response.status == 503) {
      $ons.notification.alert({
        message: `The BalanceCloud server is unavailable right now.`,
        title: `Uh oh!`
      })
      throw(`Uh oh. The BalanceCloud server is unavailable right now.`)
    } else if (error.response.status == 401) {
      if (Router.currentRoute.path !== '/signin') {
        store.dispatch('logout')
      }
    } else {
      throw(error.response)
    }
  }
)

const prepareParam = (param) => {
  if (!(param instanceof Array)) {
    return [param]
  } else {
    return param
  }
}

const parseQueryString = (params) => {
  let queryString = ''
  let queryArray =[]
  if ((typeof params == 'object') && params) {
    for (let prop in params) {
      const param = prepareParam(params[prop])
      queryArray.push({
        name: prop,
        value: param.join(',')
      })
    }
    if (queryArray.length > 0) {
      queryString = '?' + queryArray.map(item => {
        return `${item.name}=${item.value}`
      }).join('&')
    }
  }
  return queryString
}

const api = {
  get: (url) => { return service.get(url) },
  post: (url, body) => { return service.post(url, body) },
  put: (url, body) => { return service.put(url, body) },
  patch: (url, body) => { return service.patch(url, body) },
  delete: (url) => { return service.delete(url) },

  getAccounts: (params) => {
    let queryString = parseQueryString(params)
    let url = `accounts${queryString}`
    return service.get(url)
  },

  getAccountBalance: async (accountId, params) => {
    const response = await service.get(`accounts/${accountId}?with=balance`)
    const data = response.data
    return {
      data: data.balance
    }
  },

  getAccountTransactions: async (accountId, params) => {
    let queryString = parseQueryString(params)
    return service.get(`accounts/${accountId}/transactions${queryString}`)
  },

  postReward: async(payload) => {
    return service.post('rewards', { payload })
  }
}

export default api
