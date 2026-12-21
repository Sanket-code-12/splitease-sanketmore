import { useState, useEffect } from 'react'
import './App.css'
import { api, getToken, setToken, setUnauthorizedHandler } from './api'
import AuthPage from './pages/AuthPage'
import GroupsPage from './pages/GroupsPage'
import GroupPage from './pages/GroupPage'

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(!!getToken()) // verifying saved token
  const [group, setGroup] = useState(null) // the group currently open

  const logout = () => {
    setToken(null)
    setUser(null)
    setGroup(null)
  }

  // log out automatically whenever the API answers 401
  useEffect(() => {
    setUnauthorizedHandler(logout)
  }, [])

  // on page load, check the saved token with the server
  useEffect(() => {
    if (!getToken()) return
    api('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setChecking(false))
  }, [])

  const handleAuth = ({ token, user }) => {
    setToken(token)
    setUser(user)
  }

  if (checking) {
    return (
      <div className="app">
        <p className="muted">Loading…</p>
      </div>
    )
  }

  if (!user) return <AuthPage onAuth={handleAuth} />

  return (
    <div className="app">
      <div className="topbar">
        <h1>💸 SplitEasy</h1>
        <div className="topbar-right">
          <span className="muted">Hi, {user.name}</span>
          <button className="secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </div>

      {group ? (
        <GroupPage group={group} onBack={() => setGroup(null)} />
      ) : (
        <GroupsPage onOpen={setGroup} />
      )}
    </div>
  )
}
