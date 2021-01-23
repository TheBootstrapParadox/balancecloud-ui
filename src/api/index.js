import axios from 'axios'
import store from '@/store'
import Router from '@/router'

const service = axios.create({
  baseURL: `${process.env.API_HOST}${process.env.API_URL}`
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

service.interceptors.response.use(
  (response) => {
    return response
  }, error => {
    //*
    if (error.response.status == 401) {
    // Handle!
      console.log("HEY WE UNAUTHORIZED!")
      if (Router.currentRoute.path !== '/signin') {
        console.log('WE ARE NOT AT SIGN IN')
        store.dispatch('logout')
      }
    }
    // */
    throw(error.response)
  }
)

const parseQueryString = (params) => {
  let queryString = ''
  let queryArray =[]
  if ((typeof params == 'object') && params) {
    for (let prop in params) {
      queryArray.push({
        name: prop,
        value: params[prop].join(',')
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
