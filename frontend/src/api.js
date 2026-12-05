import axios from 'axios'

// Axios instance that adds the logged-in user's token to every request.
const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem('user'))
    if (user?.token) config.headers.Authorization = `Bearer ${user.token}`
  } catch {
    /* no saved user */
  }
  return config
})

export default api
