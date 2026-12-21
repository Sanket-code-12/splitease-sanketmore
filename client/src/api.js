const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const TOKEN_KEY = 'spliteasy_token'

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable, user simply stays logged in for this tab only */
  }
}

// App.jsx registers a function here that logs the user out
let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

// Calls the API with the saved token. Throws an Error with a readable message.
// A 401 on a request that carried a token means it expired or is invalid,
// so the user is logged out automatically.
export async function api(path, options = {}) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${API}${path}`, { ...options, headers })
  } catch {
    throw new Error('Cannot reach the server. Is it running?')
  }

  const data = await res.json().catch(() => ({}))

  if (res.status === 401 && token) {
    setToken(null)
    onUnauthorized()
    throw new Error('Your session expired. Please log in again.')
  }
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}
