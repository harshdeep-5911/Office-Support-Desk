import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { FiZap, FiRefreshCw, FiUserCheck, FiFlag, FiPlusCircle, FiCheckCircle, FiSend, FiAlertTriangle, FiTool } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import BackButton from '../components/BackButton'
import { Avatar, Loading, PriorityBadge, SlaChip, StatusBadge, dateTime, ticketNo, timeAgo, EmptyState } from '../components/ui'

const EVENT_ICON = { status: FiRefreshCw, priority: FiFlag, assigned: FiUserCheck, created: FiPlusCircle, escalated: FiAlertTriangle }

// One line in the timeline for non-message activity.
function eventText(e) {
  const who = e.by?.name || 'Someone'
  if (e.type === 'escalated') return 'Missed the response deadline, so it was escalated to the admins'
  if (e.type === 'assigned' && e.from === 'auto') return `Automatically assigned to ${e.to}, the least busy agent for this category`
  if (e.type === 'created') return `${who} opened this ticket`
  if (e.type === 'status') return e.to === 'closed' ? `${who} closed the ticket` : e.from === 'closed' ? `${who} reopened the ticket` : `${who} changed status from ${e.from} to ${e.to}`
  if (e.type === 'priority') return `${who} changed priority from ${e.from} to ${e.to}`
  if (e.type === 'assigned') return e.to === 'Unassigned' ? `${who} unassigned the ticket` : `${who} assigned it to ${e.to}`
  return ''
}

export default function Ticket() {
  const { ticketId } = useParams()
  const { user } = useSelector((state) => state.auth)
  const admin = user?.isAdmin
  const [ticket, setTicket] = useState(null)
  const [notes, setNotes] = useState([])
  const [agents, setAgents] = useState([])
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [resolving, setResolving] = useState(false) // admin is writing how it was fixed
  const [resolution, setResolution] = useState('')

  const load = useCallback(async () => {
    try {
      const [{ data: t }, { data: n }] = await Promise.all([api.get(`/tickets/${ticketId}`), api.get(`/tickets/${ticketId}/notes`)])
      setTicket(t)
      setNotes(n)
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }, [ticketId])

  useEffect(() => {
    load()
    if (admin) api.get('/users/agents').then(({ data }) => setAgents(data)).catch(() => {})
  }, [load, admin])

  const update = async (changes, message) => {
    try {
      const { data } = await api.put(`/tickets/${ticketId}`, changes)
      setTicket(data)
      if (message) toast.success(message)
      return true
    } catch (err) {
      toast.error(extractErrorMessage(err))
      return false
    }
  }

  const sendReply = async (e) => {
    e.preventDefault()
    if (!reply.trim()) return
    setSending(true)
    try {
      await api.post(`/tickets/${ticketId}/notes`, { text: reply })
      setReply('')
      await load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const startResolving = () => {
    setResolution(ticket.resolution || '')
    setResolving(true)
  }
  const saveResolution = async (e) => {
    e.preventDefault()
    const changes = { resolution }
    if (ticket.status !== 'closed') changes.status = 'closed'
    if (await update(changes, ticket.status === 'closed' ? 'Fix saved' : 'Ticket resolved')) setResolving(false)
  }

  if (error) return <EmptyState title="Can't open this ticket">{error}</EmptyState>
  if (!ticket) return <Loading />

  const closed = ticket.status === 'closed'
  // Messages and activity in one timeline, oldest first. Note events are shown as the notes themselves.
  const timeline = [
    ...notes.map((n) => ({ kind: 'note', at: n.createdAt, note: n })),
    ...(ticket.events || []).filter((e) => e.type !== 'note' && e.type !== 'created').map((e) => ({ kind: 'event', at: e.at, event: e })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at))

  return (
    <>
      <BackButton label='Tickets' />
      <div className='detail'>
        <section className='card'>
          <div className='detail-head'>
            <div className='row'>
              <span className='mono muted'>{ticketNo(ticket._id)}</span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {ticket.escalatedAt && ticket.status !== 'closed' && (
                <span className='esc-tag' title={`Escalated ${dateTime(ticket.escalatedAt)}`}>
                  <FiAlertTriangle /> Escalated
                </span>
              )}
              {ticket.aiAssisted && (
                <span className='ai-tag' title='Category and priority came from AI triage'>
                  <FiZap /> AI triaged
                </span>
              )}
            </div>
            <h1>{ticket.title || ticket.description.slice(0, 80)}</h1>
            <div className='detail-meta'>
              <span className='person'>
                <Avatar name={ticket.user?.name} size={22} /> {ticket.user?.name}
              </span>
              <span>opened {timeAgo(ticket.createdAt)}</span>
              <span>{ticket.product}</span>
            </div>
          </div>
          <p className='desc'>{ticket.description}</p>

          <div className='thread' aria-label='Conversation and activity'>
            {timeline.map((item, i) =>
              item.kind === 'note' ? (
                <article key={item.note._id} className={`entry ${item.note.isStaff ? 'staff' : ''}`}>
                  <Avatar name={item.note.user?.name || (item.note.isStaff ? 'Support' : ticket.user?.name)} size={32} />
                  <div>
                    <div className='entry-head'>
                      <strong>{item.note.user?.name || (item.note.isStaff ? 'Support' : ticket.user?.name)}</strong>
                      {item.note.isStaff && <span className='staff-tag'>Support</span>}
                      <span className='muted'>{dateTime(item.note.createdAt)}</span>
                    </div>
                    <p>{item.note.text}</p>
                  </div>
                </article>
              ) : (
                <div key={`e${i}`} className='event'>
                  {(() => {
                    const Icon = EVENT_ICON[item.event.type] || FiRefreshCw
                    return <Icon aria-hidden='true' />
                  })()}
                  <span>{eventText(item.event)}</span>
                  <span className='muted'>· {timeAgo(item.event.at)}</span>
                </div>
              )
            )}
          </div>

          {closed && (ticket.resolution || admin) && !resolving && (
            <div className='resolution'>
              <div className='row' style={{ gap: 8 }}>
                <FiTool aria-hidden='true' />
                <strong>How it was fixed</strong>
                <span className='spacer' />
                {admin && (
                  <button className='btn btn-ghost btn-sm' onClick={startResolving}>
                    {ticket.resolution ? 'Edit' : 'Add'}
                  </button>
                )}
              </div>
              <p className={ticket.resolution ? '' : 'muted small'}>
                {ticket.resolution || 'Not written down yet. Adding it lets people with the same problem fix it themselves.'}
              </p>
            </div>
          )}

          {resolving ? (
            <form className='reply' onSubmit={saveResolution}>
              <label htmlFor='resolution' className='label'>How was it fixed?</label>
              <textarea id='resolution' className='textarea' value={resolution} onChange={(e) => setResolution(e.target.value)}
                maxLength={1000} autoFocus
                placeholder='e.g. Forgot the saved Wi-Fi network and reconnected with the new password from the IT portal.' />
              <span className='hint'>
                Write it as steps anyone could follow, without personal details. It's shown to people who report a similar problem.
              </span>
              <div className='row'>
                <span className='spacer' />
                <button type='button' className='btn btn-ghost' onClick={() => setResolving(false)}>Cancel</button>
                <button className='btn'>
                  <FiCheckCircle /> {closed ? 'Save fix' : 'Resolve ticket'}
                </button>
              </div>
            </form>
          ) : closed ? (
            <div className='reply'>
              <p className='muted'>
                <FiCheckCircle style={{ verticalAlign: -2 }} /> This ticket is closed. Reopen it if the problem comes back.
              </p>
              <div>
                <button className='btn btn-secondary btn-sm' onClick={() => update({ status: 'open' }, 'Ticket reopened')}>
                  Reopen ticket
                </button>
              </div>
            </div>
          ) : (
            <form className='reply' onSubmit={sendReply}>
              <label htmlFor='reply' className='label'>
                {admin && ticket.user?._id !== user._id ? `Reply to ${ticket.user?.name?.split(' ')[0]}` : 'Add a note for support'}
              </label>
              <textarea id='reply' className='textarea' value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000}
                placeholder={admin ? 'Write a reply. Your note is marked as a support reply.' : 'Add details or answer support’s questions'} />
              <div className='row'>
                <span className='spacer' />
                <button type='button' className='btn btn-secondary'
                  onClick={() => (admin ? startResolving() : update({ status: 'closed' }, 'Ticket closed'))}>
                  <FiCheckCircle /> {admin ? 'Mark resolved' : 'Close ticket'}
                </button>
                <button className='btn' disabled={sending || !reply.trim()}>
                  <FiSend /> {sending ? 'Sending...' : 'Send'}
                </button>
              </div>
            </form>
          )}
        </section>

        <aside className='card side-card' aria-label='Ticket details'>
          <dl>
            <div>
              <dt>Response deadline</dt>
              <dd><SlaChip ticket={ticket} /></dd>
              {ticket.dueAt && <dd className='muted small' style={{ marginTop: 4 }}>{dateTime(ticket.dueAt)}</dd>}
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                {admin ? (
                  <select className='select' value={ticket.status} onChange={(e) => update({ status: e.target.value }, 'Status updated')} aria-label='Status'>
                    <option value='new'>New</option>
                    <option value='open'>Open</option>
                    <option value='closed'>Closed</option>
                  </select>
                ) : (
                  <StatusBadge status={ticket.status} />
                )}
              </dd>
            </div>
            <div>
              <dt>Priority</dt>
              <dd>
                {admin ? (
                  <select className='select' value={ticket.priority} onChange={(e) => update({ priority: e.target.value }, 'Priority updated. Deadline recalculated.')} aria-label='Priority'>
                    {['urgent', 'high', 'medium', 'low'].map((p) => (
                      <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                ) : (
                  <PriorityBadge priority={ticket.priority} />
                )}
              </dd>
            </div>
            <div>
              <dt>Assigned to</dt>
              <dd>
                {admin ? (
                  <select className='select' value={ticket.assignedTo?._id || ''} aria-label='Assignee'
                    onChange={(e) => update({ assignedTo: e.target.value || null }, e.target.value ? 'Ticket assigned' : 'Ticket unassigned')}>
                    <option value=''>Unassigned</option>
                    {agents.map((a) => (
                      <option key={a._id} value={a._id}>{a._id === user._id ? `${a.name} (me)` : a.name}</option>
                    ))}
                  </select>
                ) : ticket.assignedTo ? (
                  <span className='person'><Avatar name={ticket.assignedTo.name} size={24} /> {ticket.assignedTo.name}</span>
                ) : (
                  <span className='muted'>Waiting for support to pick it up</span>
                )}
              </dd>
            </div>
            {admin && !ticket.assignedTo && (
              <button className='btn btn-secondary btn-sm' onClick={() => update({ assignedTo: user._id }, 'Assigned to you')}>
                <FiUserCheck /> Assign to me
              </button>
            )}
            <div>
              <dt>Raised by</dt>
              <dd>
                {ticket.user?.name}
                <div className='muted small'>{ticket.user?.email}</div>
              </dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{ticket.product}</dd>
            </div>
            <div>
              <dt>Opened</dt>
              <dd>{dateTime(ticket.createdAt)}</dd>
            </div>
            {ticket.firstResponseAt && (
              <div>
                <dt>First reply</dt>
                <dd>{dateTime(ticket.firstResponseAt)}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </>
  )
}
