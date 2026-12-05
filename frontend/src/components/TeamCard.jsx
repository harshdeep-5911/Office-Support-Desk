import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { FiThumbsUp } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import { TICKET_CATEGORIES } from '../constants'
import { Avatar, Loading } from './ui'

// Admin card: each agent's open tickets, and which categories they take. New tickets are
// auto-assigned to the least busy agent for their category.
export default function TeamCard({ selfSolved }) {
  const [agents, setAgents] = useState(null)
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    api.get('/users/agents').then(({ data }) => setAgents(data)).catch(() => setAgents([]))
  }, [])

  const toggle = async (agent, category) => {
    const categories = agent.categories.includes(category)
      ? agent.categories.filter((c) => c !== category)
      : [...agent.categories, category]
    try {
      await api.put(`/users/agents/${agent._id}`, { categories })
      setAgents((list) => list.map((a) => (a._id === agent._id ? { ...a, categories } : a)))
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const max = Math.max(1, ...(agents || []).map((a) => a.openTickets))

  return (
    <section className='card'>
      <div className='card-head'>
        <h2>Support team</h2>
        <span className='muted small'>Auto-assigns to the least busy</span>
      </div>
      {agents === null ? (
        <Loading />
      ) : agents.length === 0 ? (
        <p className='muted small' style={{ padding: 20 }}>
          No agents yet. Add support staff emails to ADMIN_EMAILS in backend/.env.
        </p>
      ) : (
        <ul className='team'>
          {agents.map((a) => (
            <li key={a._id}>
              <div className='team-row'>
                <Avatar name={a.name} size={28} />
                <div className='list-main'>
                  <strong>{a.name}</strong>
                  <span className='muted small'>{a.categories.length ? a.categories.join(', ') : 'Any category'}</span>
                </div>
                <div className='bar-track' style={{ width: 70 }} title={`${a.openTickets} open`}>
                  <div className='bar-fill' style={{ width: `${(a.openTickets / max) * 100}%`, background: 'var(--brand)' }} />
                </div>
                <span className='small' style={{ minWidth: 48 }}>{a.openTickets} open</span>
                <button className='btn btn-ghost btn-sm' onClick={() => setEditing(editing === a._id ? null : a._id)}
                  aria-expanded={editing === a._id}>
                  {editing === a._id ? 'Done' : 'Categories'}
                </button>
              </div>
              {editing === a._id && (
                <fieldset className='chips'>
                  <legend className='sr-only'>Categories {a.name} handles</legend>
                  {TICKET_CATEGORIES.map((c) => (
                    <label key={c} className={a.categories.includes(c) ? 'on' : ''}>
                      <input type='checkbox' checked={a.categories.includes(c)} onChange={() => toggle(a, c)} /> {c}
                    </label>
                  ))}
                  <span className='hint'>None ticked means they take any category.</span>
                </fieldset>
              )}
            </li>
          ))}
        </ul>
      )}
      {selfSolved != null && (
        <p className='muted small team-foot'>
          <FiThumbsUp aria-hidden='true' /> {selfSolved} problem{selfSolved === 1 ? '' : 's'} solved
          from past fixes in the last 30 days, with no ticket raised.
        </p>
      )}
    </section>
  )
}
