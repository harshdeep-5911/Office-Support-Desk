import { useState } from 'react'
import { FiEye, FiEyeOff, FiInbox } from 'react-icons/fi'

// Short, readable ticket number from the Mongo id, e.g. #A3F91C
export const ticketNo = (id = '') => `#${String(id).slice(-6).toUpperCase()}`

export const timeAgo = (iso) => {
  if (!iso) return ''
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export const dateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''

// "3h 20m" style duration
const span = (ms) => {
  const m = Math.round(Math.abs(ms) / 60000)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h}h ${m % 60}m`
  return `${Math.floor(h / 24)}d ${h % 24}h`
}

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{status}</span>
}

export function PriorityBadge({ priority = 'medium' }) {
  return (
    <span className={`prio prio-${priority}`}>
      <i aria-hidden='true'>
        <b />
        <b />
        <b />
        <b />
      </i>
      {priority}
    </span>
  )
}

// Time left before the SLA deadline, or how late it is.
export function SlaChip({ ticket }) {
  if (!ticket.dueAt) return <span className='sla sla-ok'>No SLA</span>
  if (ticket.status === 'closed') {
    const onTime = ticket.resolvedAt && new Date(ticket.resolvedAt) <= new Date(ticket.dueAt)
    return <span className={`sla ${onTime ? 'sla-done' : 'sla-ok'}`}>{onTime ? 'Met SLA' : 'Closed late'}</span>
  }
  const left = new Date(ticket.dueAt) - Date.now()
  if (left < 0) return <span className='sla sla-late' title={`Due ${dateTime(ticket.dueAt)}`}>Overdue {span(left)}</span>
  return (
    <span className={`sla ${left < 2 * 3600000 ? 'sla-soon' : 'sla-ok'}`} title={`Due ${dateTime(ticket.dueAt)}`}>
      Due in {span(left)}
    </span>
  )
}

const COLORS = ['#136F63', '#175CD3', '#6941C6', '#B54708', '#C11574', '#067647', '#344054']
export function Avatar({ name = '?', size = 32 }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'
  const color = COLORS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length]
  return (
    <span className='avatar' style={{ width: size, height: size, fontSize: size * 0.4, background: color }} aria-hidden='true'>
      {initials}
    </span>
  )
}

export function Loading() {
  return (
    <div className='loading' role='status'>
      <span className='spinner' />
      <span className='sr-only'>Loading</span>
    </div>
  )
}

export function EmptyState({ icon: Icon = FiInbox, title, children, action }) {
  return (
    <div className='empty'>
      <Icon aria-hidden='true' />
      {title && <h3>{title}</h3>}
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function PasswordField({ id, label, ...props }) {
  const [show, setShow] = useState(false)
  return (
    <div className='field'>
      <label htmlFor={id}>{label}</label>
      <div className='input-wrap'>
        <input id={id} className='input' type={show ? 'text' : 'password'} {...props} />
        <button type='button' className='icon-btn' onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
          {show ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
    </div>
  )
}
