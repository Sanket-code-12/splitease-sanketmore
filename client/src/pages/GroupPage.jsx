import { useState, useEffect } from 'react'
import { api } from '../api'

const money = (n) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

export default function GroupPage({ group, onBack }) {
  const names = group.members
  const base = `/api/groups/${group._id}/expenses`

  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [excluded, setExcluded] = useState([]) // members NOT sharing this expense

  const load = async () => {
    try {
      setExpenses(await api(base))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group._id])

  const payer = names.includes(paidBy) ? paidBy : names[0]
  const sharedBy = names.filter((n) => !excluded.includes(n))

  const toggleShare = (name) =>
    setExcluded((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    )

  const addExpense = async (e) => {
    e.preventDefault()
    if (sharedBy.length === 0) {
      return setError('Select at least one person to share this expense.')
    }
    try {
      const expense = await api(base, {
        method: 'POST',
        body: JSON.stringify({
          description,
          amount,
          paidBy: payer,
          // everyone selected = empty list (means "everyone")
          sharedBy: sharedBy.length === names.length ? [] : sharedBy,
        }),
      })
      setExpenses([expense, ...expenses])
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
      await api(`${base}/${id}`, { method: 'DELETE' })
      setExpenses(expenses.filter((x) => x._id !== id))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // ---------- calculations (derived, never stored) ----------
  const sharers = (x) => (x.sharedBy.length ? x.sharedBy : names)

  const total = expenses.reduce((sum, x) => sum + x.amount, 0)
  const equalShare = total / names.length

  const balances = names.map((name) => {
    const paid = expenses
      .filter((x) => x.paidBy === name)
      .reduce((sum, x) => sum + x.amount, 0)
    const share = expenses
      .filter((x) => sharers(x).includes(name))
      .reduce((sum, x) => sum + x.amount / sharers(x).length, 0)
    return { name, paid, net: paid - share }
  })

  return (
    <>
      <div className="group-head">
        <button className="secondary" onClick={onBack}>
          ← All groups
        </button>
        <h2>{group.name}</h2>
      </div>

      {error && (
        <div className="error">
          {error}
          <button className="link" onClick={load}>
            Retry
          </button>
        </div>
      )}

      <section className="card">
        <h2>Add an expense</h2>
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

      <section className="card">
        <h2>Expenses</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : expenses.length === 0 ? (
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
                    {x.sharedBy.length === 0 || x.sharedBy.length === names.length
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

      <section className="card">
        <h2>Totals</h2>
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

      <section className="card">
        <h2>Balances</h2>
        <ul className="list">
          {balances.map(({ name, paid, net }) => {
            const settled = Math.abs(net) < 0.005
            return (
              <li key={name}>
                <div>
                  <strong>{name}</strong>
                  <div className="muted">Paid {money(paid)}</div>
                </div>
                <span className={settled ? 'even' : net > 0 ? 'owed' : 'owes'}>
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
    </>
  )
}
