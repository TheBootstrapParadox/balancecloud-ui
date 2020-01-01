import axios from 'axios'
import store from '@/store'

const service = axios.create({
  baseURL: `${process.env.API_HOST}${process.env.API_URL}`
})

service.interceptors.request.use((config) => {
  const token = store.state.app.token
  if(token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // const session = store.state.auth.session
  // if (session) {
  //   config.headers.session = session
  // }
  return config
}, error => {
  Promise.reject(error)
})

service.interceptors.response.use((response) => {
  return response
}, error => {
  // console.warn(error)
  // Promise.reject(error.response)
  throw(error)
})

export default service
