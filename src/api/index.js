import request from '@/utils/request'
// import store from '@/store'

const api = {
  get: (url) => {
    return request.get(url)
  },

  post: (url, body) => {
    return request.post(url, body)
  },

  put: (url, body) => {
    return request.put(url, body)
  },

  delete: (url) => {
    return request.delete(url)
  },

}

export default api
