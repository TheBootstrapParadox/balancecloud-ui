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
  config.headers['Accept'] = 'application/json'
  config.headers['Content-Type'] = 'application/json'
  return config
}, error => {
  Promise.reject(error)
})

service.interceptors.response.use((response) => {
  return response
}, error => {
//*
  if (error.response.status == 401) {
  // Handle!
  console.log("HEY WE UNAUTHORIZED!")
}
// */
  throw(error.response)
})

export default service
