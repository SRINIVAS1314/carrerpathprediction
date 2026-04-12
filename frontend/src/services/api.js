import axios from 'axios'

/**
 * Axios client for SmartCareer API. Set VITE_API_URL in .env for production.
 */
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartcareer_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
