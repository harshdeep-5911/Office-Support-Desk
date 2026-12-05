import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { FiPlus, FiSearch, FiInbox } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import { TICKET_CATEGORIES } from '../constants'
import { Avatar, EmptyState, Loading, PriorityBadge, SlaChip, StatusBadge, ticketNo, timeAgo } from '../components/ui'

const STATUS_TABS = [
  ['', 'All'],
  ['new', 'New'],
  ['open', 'Open'],
  ['closed', 'Closed'],
]

// Ticket list with search and filters. Admins can switch between the whole queue,
// tickets assigned to them, unassigned tickets and their own.
export default function MyTickets() {
  const { user } = useSelector((state) => state.auth)
  const admin = user?.isAdmin
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [tickets, setTickets] = useState(null)
  const [q, setQ] = useState(params.get('q') || '')

  const scope = params.get('scope') || (admin ? 'all' : 'mine')
  const status = params.get('status') || ''
  const priority = params.get('priority') || ''
  const category = params.get('category') || ''
  const overdue = params.get('overdue') === 'true'

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    setParams(next, { replace: true })
  }

  // Wait until typing pauses before searching.
  useEffect(() => {
    const t = setTimeout(() => setParam('q', q.trim()), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  useEffect(() => {
    setTickets(null)
    api
      .get('/tickets', {
        params: { scope, priority: priority || undefined, category: category || undefined, q: params.get('q') || undefined, overdue: overdue || undefined },
      })
      .then(({ data }) => setTickets(data))
      .catch((err) => {
        toast.error(extractErrorMessage(err))
        setTickets([])
      })
  }, [scope, priority, category, overdue, params])

  // Status is filtered here so the tab counts stay visible.
  const counts = useMemo(() => {
    const c = { '': tickets?.length || 0 }
    ;(tickets || []).forEach((t) => (c[t.status] = (c[t.status] || 0) + 1))
    return c
  }, [tickets])
  const visible = (tickets || []).filter((t) => !status || t.status === status)
  const showRequester = admin && scope !== 'mine'

  return (
    <>
      <div className='page-head'>
        <div>
          <h1>Tickets</h1>
          <p>{admin ? 'The support queue. Click a ticket to reply, assign it or change its priority.' : 'Everything you have reported, newest first.'}</p>
        </div>
        <Link to='/new-ticket' className='btn'>
          <FiPlus /> New ticket
        </Link>
      </div>

      {admin && (
        <div className='seg' role='tablist' aria-label='Which tickets'>
          {[['all', 'All tickets'], ['assigned', 'Assigned to me'], ['unassigned', 'Unassigned'], ['mine', 'Raised by me']].map(([key, label]) => (
            <button key={key} role='tab' aria-selected={scope === key} onClick={() => setParam('scope', key)}>
              {label}
            </button>
          ))}
        </div>
      )}

      <section className='card'>
        <div className='tabs' role='tablist' aria-label='Status'>
          {STATUS_TABS.map(([key, label]) => (
            <button key={key || 'all'} role='tab' aria-selected={status === key} onClick={() => setParam('status', key)}>
              {label}
              <span className='count'>{counts[key] || 0}</span>
            </button>
          ))}
        </div>
        <div className='toolbar'>
          <div className='input-wrap search'>
            <FiSearch className='lead-icon' />
            <input className='input with-icon' type='search' placeholder='Search title or description' value={q}
              onChange={(e) => setQ(e.target.value)} aria-label='Search tickets' />
          </div>
          <select className='select' value={priority} onChange={(e) => setParam('priority', e.target.value)} aria-label='Priority'>
            <option value=''>Any priority</option>
            {['urgent', 'high', 'medium', 'low'].map((p) => (
              <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <select className='select' value={category} onChange={(e) => setParam('category', e.target.value)} aria-label='Category'>
            <option value=''>Any category</option>
            {TICKET_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label className='row small' style={{ gap: 6, cursor: 'pointer' }}>
            <input type='checkbox' checked={overdue} onChange={(e) => setParam('overdue', e.target.checked ? 'true' : '')} />
            Overdue only
          </label>
        </div>

        {tickets === null ? (
          <Loading />
        ) : visible.length === 0 ? (
          <EmptyState icon={FiInbox} title='No tickets here'
            action={!tickets.length && !params.toString() ? <Link to='/new-ticket' className='btn btn-sm'>Raise a ticket</Link> : null}>
            {tickets.length || params.toString() ? 'Try a different filter or search.' : "When you report a problem it'll show up here."}
          </EmptyState>
        ) : (
          <div className='table-wrap'>
            <table className='table'>
              <thead>
                <tr>
                  <th>Ticket</th>
                  {showRequester && <th>Raised by</th>}
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Deadline</th>
                  {admin && <th>Assignee</th>}
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t) => (
                  <tr key={t._id} className={`clickable ${t.status !== 'closed' && t.dueAt && new Date(t.dueAt) < Date.now() ? 'row-late' : ''}`}
                    onClick={() => navigate(`/ticket/${t._id}`)}>
                    <td>
                      <div className='t-title'>
                        <Link to={`/ticket/${t._id}`} onClick={(e) => e.stopPropagation()}>
                          <strong>{t.title || t.description}</strong>
                        </Link>
                        <span className='muted small'>
                          <span className='mono'>{ticketNo(t._id)}</span> · {t.product}
                          {t.escalatedAt && t.status !== 'closed' && <span className='esc-tag' style={{ marginLeft: 6 }}>Escalated</span>}
                        </span>
                      </div>
                    </td>
                    {showRequester && (
                      <td>
                        <span className='person'>
                          <Avatar name={t.user?.name} size={24} /> {t.user?.name || 'Unknown'}
                        </span>
                      </td>
                    )}
                    <td><PriorityBadge priority={t.priority} /></td>
                    <td><StatusBadge status={t.status} /></td>
                    <td><SlaChip ticket={t} /></td>
                    {admin && (
                      <td>
                        {t.assignedTo ? (
                          <span className='person'>
                            <Avatar name={t.assignedTo.name} size={24} /> {t.assignedTo.name}
                          </span>
                        ) : (
                          <span className='muted small'>Unassigned</span>
                        )}
                      </td>
                    )}
                    <td className='muted small'>{timeAgo(t.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
