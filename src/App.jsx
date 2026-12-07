import { useState } from 'react'
import './App.css'

const MAX_PEOPLE = 6
const MIN_PEOPLE = 2

const money = (n) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

export default function App() {
  const [people, setPeople] = useState([])
  const [nameInput, setNameInput] = useState('')
  const [expenses, setExpenses] = useState([])

  // expense form
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [excluded, setExcluded] = useState([]) // people NOT sharing this expense
  const [error, setError] = useState('')

  const ready = people.length >= MIN_PEOPLE

  // ---------- group setup ----------
  const addPerson = (e) => {
    e.preventDefault()
    const name = nameInput.trim()
    if (!name) return
    if (people.length >= MAX_PEOPLE) {
      setError(`You can add up to ${MAX_PEOPLE} people.`)
      return
    }
    if (people.some((p) => p.toLowerCase() === name.toLowerCase())) {
      setError(`${name} is already in the group.`)
      return
    }
    setPeople([...people, name])
    setNameInput('')
    setError('')
  }

  const resetAll = () => {
    if (window.confirm('Clear the group and all expenses?')) {
      setPeople([])
      setExpenses([])
      setPaidBy('')
      setExcluded([])
      setError('')
    }
  }

  // ---------- expense form ----------
  const payer = paidBy || people[0] || ''
  const sharedBy = people.filter((p) => !excluded.includes(p))

  const toggleShare = (name) =>
    setExcluded((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    )

  const addExpense = (e) => {
    e.preventDefault()
    const value = parseFloat(amount)
    if (!description.trim()) return setError('Please enter a description.')
    if (!value || value <= 0) return setError('Enter an amount greater than 0.')
    if (sharedBy.length === 0)
      return setError('Select at least one person to share this expense.')

    setExpenses([
      ...expenses,
      {
        id: Date.now(),
        description: description.trim(),
        amount: value,
        paidBy: payer,
        sharedBy,
      },
    ])
    setDescription('')
    setAmount('')
    setExcluded([])
    setError('')
  }

  const deleteExpense = (id) =>
    setExpenses(expenses.filter((x) => x.id !== id))

  // ---------- calculations (derived, never stored) ----------
  const total = expenses.reduce((sum, x) => sum + x.amount, 0)
  const equalShare = people.length ? total / people.length : 0

  const balances = people.map((name) => {
    const paid = expenses
      .filter((x) => x.paidBy === name)
      .reduce((sum, x) => sum + x.amount, 0)
    const share = expenses
      .filter((x) => x.sharedBy.includes(name))
      .reduce((sum, x) => sum + x.amount / x.sharedBy.length, 0)
    return { name, paid, share, net: paid - share }
  })

  return (
    <div className="app">
      <header>
        <h1>💸 SplitEasy</h1>
        <p>Add friends, log shared expenses, see who owes whom.</p>
      </header>

      {error && <div className="error">{error}</div>}

      {/* Group setup */}
      <section className="card">
        <h2>1. Your group</h2>
        <form className="row" onSubmit={addPerson}>
          <input
            placeholder="Add a name (e.g. Aman)"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <button type="submit">Add</button>
        </form>
        <div className="chips">
          {people.map((p) => (
            <span className="chip" key={p}>
              {p}
            </span>
          ))}
        </div>
        <small>
          {people.length}/{MAX_PEOPLE} people
          {!ready && ` — add at least ${MIN_PEOPLE} to start`}
        </small>
        {people.length > 0 && (
          <button className="link" onClick={resetAll}>
            Start over
          </button>
        )}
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
                {people.map((p) => (
                  <option key={p} value={p}>
                    Paid by {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <small>Shared by (uncheck to leave someone out):</small>
              <div className="checks">
                {people.map((p) => (
                  <label key={p}>
                    <input
                      type="checkbox"
                      checked={!excluded.includes(p)}
                      onChange={() => toggleShare(p)}
                    />
                    {p}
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
                <li key={x.id}>
                  <div>
                    <strong>{x.description}</strong>
                    <div className="muted">
                      {x.paidBy} paid · split among{' '}
                      {x.sharedBy.length === people.length
                        ? 'everyone'
                        : x.sharedBy.join(', ')}
                    </div>
                  </div>
                  <div className="right">
                    <span>{money(x.amount)}</span>
                    <button
                      className="danger"
                      onClick={() => deleteExpense(x.id)}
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
