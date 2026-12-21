import { useState, useEffect } from 'react'
import { api } from '../api'

const MIN_MEMBERS = 2
const MAX_MEMBERS = 6

export default function GroupsPage({ onOpen }) {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [groupName, setGroupName] = useState('')
  const [memberInput, setMemberInput] = useState('')
  const [members, setMembers] = useState([])

  const load = async () => {
    try {
      setGroups(await api('/api/groups'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const addMember = (e) => {
    e.preventDefault()
    const name = memberInput.trim()
    if (!name) return
    if (members.length >= MAX_MEMBERS) {
      return setError(`A group can have up to ${MAX_MEMBERS} members.`)
    }
    if (members.some((m) => m.toLowerCase() === name.toLowerCase())) {
      return setError(`${name} is already added.`)
    }
    setMembers([...members, name])
    setMemberInput('')
    setError('')
  }

  const removeMember = (name) => setMembers(members.filter((m) => m !== name))

  const createGroup = async (e) => {
    e.preventDefault()
    if (!groupName.trim()) return setError('Give your group a name.')
    if (members.length < MIN_MEMBERS) {
      return setError(`Add at least ${MIN_MEMBERS} members.`)
    }
    try {
      const group = await api('/api/groups', {
        method: 'POST',
        body: JSON.stringify({ name: groupName, members }),
      })
      setGroups([group, ...groups])
      setGroupName('')
      setMembers([])
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteGroup = async (group) => {
    if (!window.confirm(`Delete "${group.name}" and all its expenses?`)) return
    try {
      await api(`/api/groups/${group._id}`, { method: 'DELETE' })
      setGroups(groups.filter((g) => g._id !== group._id))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      {error && <div className="error">{error}</div>}

      <section className="card">
        <h2>Create a group</h2>
        <form className="stack" onSubmit={createGroup}>
          <input
            placeholder="Group name (e.g. Goa Trip)"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </form>

        <form className="row member-row" onSubmit={addMember}>
          <input
            placeholder="Add a member name"
            value={memberInput}
            onChange={(e) => setMemberInput(e.target.value)}
          />
          <button type="submit" className="secondary" disabled={members.length >= MAX_MEMBERS}>
            Add member
          </button>
        </form>

        <div className="chips">
          {members.map((m) => (
            <span className="chip" key={m}>
              {m}
              <button
                type="button"
                className="chip-x"
                onClick={() => removeMember(m)}
                aria-label={`Remove ${m}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <small>
          {members.length}/{MAX_MEMBERS} members
          {members.length < MIN_MEMBERS && ` — add at least ${MIN_MEMBERS}`}
        </small>

        <button className="wide" onClick={createGroup}>
          Create group
        </button>
      </section>

      <section className="card">
        <h2>Your groups</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : groups.length === 0 ? (
          <p className="muted">No groups yet. Create your first one above.</p>
        ) : (
          <ul className="list">
            {groups.map((g) => (
              <li key={g._id}>
                <div>
                  <strong>{g.name}</strong>
                  <div className="muted">{g.members.join(', ')}</div>
                </div>
                <div className="right">
                  <button onClick={() => onOpen(g)}>Open</button>
                  <button className="danger" onClick={() => deleteGroup(g)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
