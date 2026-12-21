import { useState } from 'react'
import { api } from '../api'

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const body = isRegister
        ? { name, email, password }
        : { email, password }
      const data = await api(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      onAuth(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register')
    setError('')
  }

  return (
    <div className="app auth">
      <header>
        <h1>💸 SplitEasy</h1>
        <p>Split shared expenses with friends.</p>
      </header>

      <section className="card">
        <h2>{isRegister ? 'Create your account' : 'Log in'}</h2>
        {error && <div className="error">{error}</div>}

        <form className="stack" onSubmit={submit}>
          {isRegister && (
            <input
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            type="password"
            placeholder={isRegister ? 'Password (min 6 characters)' : 'Password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          <button type="submit" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Register' : 'Log in'}
          </button>
        </form>

        <p className="muted switch">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <button className="link plain" onClick={switchMode}>
            {isRegister ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </section>
    </div>
  )
}
