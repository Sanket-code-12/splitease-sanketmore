import { useState, useEffect } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const MAX_PEOPLE = 6
const MIN_PEOPLE = 2

const money = (n) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

// small helper: call the API, throw a readable Error on failure
async function api(path, options = {}) {
  let res
  try {
    res = await fetch(`${API}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new Error('Cannot reach the server. Is it running?')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export default function App() {
  const [people, setPeople] = useState([]) // [{ _id, name }]
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [nameInput, setNameInput] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [excluded, setExcluded] = useState([]) // names NOT sharing this expense

  const names = people.map((p) => p.name)
  const ready = people.length >= MIN_PEOPLE

  // ---------- load data on start ----------
  const loadAll = async () => {
    try {
      const [p, e] = await Promise.all([api('/api/people'), api('/api/expenses')])
      setPeople(p)
      setExpenses(e)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  // ---------- people ----------
  const addPerson = async (e) => {
    e.preventDefault()
    const name = nameInput.trim()
    if (!name) return
    try {
      const person = await api('/api/people', {
        method: 'POST',
        body: JSON.stringify({ name }),
      })
      setPeople([...people, person])
      setNameInput('')
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const removePerson = async (person) => {
    if (
      !window.confirm(
        `Remove ${person.name}? Expenses they paid will be deleted too.`
      )
    )
      return
    try {
      await api(`/api/people/${person._id}`, { method: 'DELETE' })
      setPaidBy('')
      setExcluded([])
      await loadAll() // server also removed their expenses
    } catch (err) {
      setError(err.message)
    }
  }

  // ---------- expenses ----------
  const payer = names.includes(paidBy) ? paidBy : names[0] || ''
  const sharedBy = names.filter((n) => !excluded.includes(n))

  const toggleShare = (name) =>
    setExcluded((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    )

  const addExpense = async (e) => {
    e.preventDefault()
    if (sharedBy.length === 0)
      return setError('Select at least one person to share this expense.')
    try {
      const expense = await api('/api/expenses', {
        method: 'POST',
        body: JSON.stringify({
          description,
          amount,
          paidBy: payer,
          // everyone selected = send empty list (means "everyone")
          sharedBy: sharedBy.length === names.length ? [] : sharedBy,
        }),
      })
      setExpenses([expense, ...expenses]) // newest first
      setDescription('')
      setAmount('')
      setExcluded([])
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteExpense = async (id) => {
    try {
      await api(`/api/expenses/${id}`, { method: 'DELETE' })
      setExpenses(expenses.filter((x) => x._id !== id))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // ---------- calculations (derived, never stored) ----------
  const sharers = (x) => (x.sharedBy.length ? x.sharedBy : names)

  const total = expenses.reduce((sum, x) => sum + x.amount, 0)
  const equalShare = people.length ? total / people.length : 0

  const balances = names.map((name) => {
    const paid = expenses
      .filter((x) => x.paidBy === name)
      .reduce((sum, x) => sum + x.amount, 0)
    const share = expenses
      .filter((x) => sharers(x).includes(name))
      .reduce((sum, x) => sum + x.amount / sharers(x).length, 0)
    return { name, paid, net: paid - share }
  })

  if (loading) {
    return (
      <div className="app">
        <p className="muted">Loading…</p>
      </div>
    )
  }

  return (
    <div className="app">
      <header>
        <h1>💸 SplitEasy</h1>
        <p>Add friends, log shared expenses, see who owes whom.</p>
      </header>

      {error && (
        <div className="error">
          {error}
          <button className="link" onClick={loadAll}>
            Retry
          </button>
        </div>
      )}

      {/* Group setup */}
      <section className="card">
        <h2>1. Your group</h2>
        <form className="row" onSubmit={addPerson}>
          <input
            placeholder="Add a name (e.g. Aman)"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <button type="submit" disabled={people.length >= MAX_PEOPLE}>
            Add
          </button>
        </form>
        <div className="chips">
          {people.map((p) => (
            <span className="chip" key={p._id}>
              {p.name}
              <button
                className="chip-x"
                onClick={() => removePerson(p)}
                aria-label={`Remove ${p.name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <small>
          {people.length}/{MAX_PEOPLE} people
          {!ready && ` — add at least ${MIN_PEOPLE} to start`}
        </small>
      </section>

      {/* Expense form */}
      {ready && (
        <section className="card">
          <h2>2. Add an expense</h2>
          <form className="stack" onSubmit={addExpense}>
            <input
              placeholder="Description (e.g. Dinner)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="row">
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <select value={payer} onChange={(e) => setPaidBy(e.target.value)}>
                {names.map((n) => (
                  <option key={n} value={n}>
                    Paid by {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <small>Shared by (uncheck to leave someone out):</small>
              <div className="checks">
                {names.map((n) => (
                  <label key={n}>
                    <input
                      type="checkbox"
                      checked={!excluded.includes(n)}
                      onChange={() => toggleShare(n)}
                    />
                    {n}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit">Add expense</button>
          </form>
        </section>
      )}

      {/* Expense list */}
      {ready && (
        <section className="card">
          <h2>3. Expenses</h2>
          {expenses.length === 0 ? (
            <p className="muted">No expenses yet.</p>
          ) : (
            <ul className="list">
              {expenses.map((x) => (
                <li key={x._id}>
                  <div>
                    <strong>{x.description}</strong>
                    <div className="muted">
                      {x.paidBy} paid ·{' '}
                      {new Date(x.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}{' '}
                      · split among{' '}
                      {x.sharedBy.length === 0 ||
                      x.sharedBy.length === people.length
                        ? 'everyone'
                        : x.sharedBy.join(', ')}
                    </div>
                  </div>
                  <div className="right">
                    <span>{money(x.amount)}</span>
                    <button
                      className="danger"
                      onClick={() => deleteExpense(x._id)}
                      aria-label={`Delete ${x.description}`}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Totals */}
      {ready && (
        <section className="card">
          <h2>4. Totals</h2>
          <div className="totals">
            <div>
              <span className="muted">Total spent</span>
              <strong>{money(total)}</strong>
            </div>
            <div>
              <span className="muted">Equal share per person</span>
              <strong>{money(equalShare)}</strong>
            </div>
          </div>
        </section>
      )}

      {/* Balances */}
      {ready && (
        <section className="card">
          <h2>5. Balances</h2>
          <ul className="list">
            {balances.map(({ name, paid, net }) => {
              const settled = Math.abs(net) < 0.005
              return (
                <li key={name}>
                  <div>
                    <strong>{name}</strong>
                    <div className="muted">Paid {money(paid)}</div>
                  </div>
                  <span
                    className={settled ? 'even' : net > 0 ? 'owed' : 'owes'}
                  >
                    {settled
                      ? 'All settled'
                      : net > 0
                      ? `is owed ${money(net)}`
                      : `owes ${money(-net)}`}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
