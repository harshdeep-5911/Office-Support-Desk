import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FiPlus, FiAlertTriangle, FiClock, FiCheckCircle, FiInbox } from 'react-icons/fi'
import api from '../api'
import TeamCard from '../components/TeamCard'
import { extractErrorMessage } from '../utils'
import { Loading, PriorityBadge, SlaChip, StatusBadge, ticketNo, timeAgo, EmptyState } from '../components/ui'

const fmtHours = (h) => (h == null ? '–' : h < 1 ? `${Math.round(h * 60)}m` : h < 48 ? `${h}h` : `${Math.round(h / 24)}d`)
const dayLabel = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function Kpi({ label, value, note, icon: Icon, alert }) {
  return (
    <div className={`card kpi ${alert ? 'kpi-alert' : ''}`}>
      <div className='kpi-label'>
        {Icon && <Icon aria-hidden='true' />} {label}
      </div>
      <div className='kpi-value'>{value}</div>
      {note && <div className='kpi-note'>{note}</div>}
    </div>
  )
}

function Bars({ data, color = 'var(--brand)' }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  if (!data.length) return <p className='muted small' style={{ padding: 20 }}>No tickets yet.</p>
  return (
    <div className='bars'>
      {data.map((d) => (
        <div key={d.name} className='bar-row'>
          <span style={{ textTransform: 'capitalize' }}>{d.name}</span>
          <div className='bar-track'>
            <div className='bar-fill' style={{ width: `${(d.value / max) * 100}%`, background: color }} />
          </div>
          <span>{d.value}</span>
        </div>
      ))}
    </div>
  )
}

const PRIORITY_COLORS = { urgent: 'var(--urgent)', high: 'var(--high)', medium: 'var(--medium)', low: 'var(--low)' }

export default function Dashboard() {
  const { user } = useSelector((state) => state.auth)
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState(null)
  const [attention, setAttention] = useState(null)
  const admin = user?.isAdmin

  useEffect(() => {
    api.get('/stats').then(({ data }) => setStats(data)).catch((err) => toast.error(extractErrorMessage(err)))
    api
      .get('/tickets', { params: { scope: admin ? 'all' : 'mine' } })
      .then(({ data }) => {
        setRecent(data.slice(0, 6))
        if (admin) {
          // Overdue first, then unassigned new tickets
          const open = data.filter((t) => t.status !== 'closed')
          const overdue = open.filter((t) => t.dueAt && new Date(t.dueAt) < new Date())
          const unassigned = open.filter((t) => !t.assignedTo && !overdue.includes(t))
          setAttention([...overdue, ...unassigned].slice(0, 6))
        }
      })
      .catch(() => setRecent([]))
  }, [admin])

  if (!stats) return <Loading />
  const t = stats.totals
  const first = user?.name?.split(' ')[0]

  return (
    <>
      <div className='page-head'>
        <div>
          <h1>{admin ? 'Support overview' : `Hi ${first}`}</h1>
          <p>{admin ? 'Everything in the queue right now, and how the team is doing.' : 'Your tickets at a glance.'}</p>
        </div>
        <div className='welcome-actions'>
          <Link to='/new-ticket' className='btn'>
            <FiPlus /> New ticket
          </Link>
        </div>
      </div>

      <section className='kpis' aria-label='Key numbers'>
        <Kpi label='Open tickets' icon={FiInbox} value={t.open} note={admin ? `${t.unassigned} unassigned` : `${t.new} waiting for a first reply`} />
        <Kpi label='Overdue' icon={FiAlertTriangle} value={t.overdue} alert={t.overdue > 0}
          note={admin && t.escalated ? `${t.escalated} escalated to admins` : 'Past their response deadline'} />
        <Kpi label='Avg. time to resolve' icon={FiClock} value={fmtHours(stats.avgResolutionHours)}
          note={stats.avgFirstResponseHours != null ? `First reply in ${fmtHours(stats.avgFirstResponseHours)}` : 'No replies yet'} />
        <Kpi label='Resolved on time' icon={FiCheckCircle} value={stats.slaMetPercent == null ? '–' : `${stats.slaMetPercent}%`}
          note={`${t.closed} closed in total`} />
      </section>

      <div className='dash-grid'>
        <section className='card'>
          <div className='card-head'>
            <h2>Tickets, last 14 days</h2>
          </div>
          <div className='chart-box'>
            <div className='legend'>
              <span><i style={{ background: '#136F63' }} />Opened</span>
              <span><i style={{ background: '#98A2B3' }} />Closed</span>
            </div>
            <ResponsiveContainer width='100%' height={220}>
              <AreaChart data={stats.perDay} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id='opened' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='0' stopColor='#136F63' stopOpacity={0.25} />
                    <stop offset='1' stopColor='#136F63' stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke='#EAECF0' vertical={false} />
                <XAxis dataKey='date' tickFormatter={dayLabel} tick={{ fontSize: 12, fill: '#667085' }} tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#667085' }} tickLine={false} axisLine={false} />
                <Tooltip
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className='chart-tip'>
                        <strong>{dayLabel(label)}</strong>
                        <div>{payload[0].payload.created} opened · {payload[0].payload.closed} closed</div>
                      </div>
                    ) : null
                  }
                />
                <Area type='monotone' dataKey='created' stroke='#136F63' strokeWidth={2} fill='url(#opened)' />
                <Area type='monotone' dataKey='closed' stroke='#98A2B3' strokeWidth={2} fill='none' strokeDasharray='4 4' />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className='card'>
          <div className='card-head'>
            <h2>Open by priority</h2>
          </div>
          <div className='bars'>
            {stats.byPriority.map((p) => (
              <div key={p.name} className='bar-row'>
                <PriorityBadge priority={p.name} />
                <div className='bar-track'>
                  <div className='bar-fill' style={{ width: `${(p.value / Math.max(1, ...stats.byPriority.map((x) => x.value))) * 100}%`, background: PRIORITY_COLORS[p.name] }} />
                </div>
                <span>{p.value}</span>
              </div>
            ))}
          </div>
          <div className='card-head' style={{ borderTop: '1px solid var(--line)' }}>
            <h2>By category</h2>
          </div>
          <Bars data={stats.byCategory.slice(0, 6)} />
        </section>

        {admin && (
          <section className='card'>
            <div className='card-head'>
              <h2>Needs attention</h2>
              <Link to='/tickets' className='small'>All tickets</Link>
            </div>
            {attention === null ? (
              <Loading />
            ) : attention.length === 0 ? (
              <EmptyState icon={FiCheckCircle} title='All caught up'>No overdue or unassigned tickets.</EmptyState>
            ) : (
              <ul className='list'>
                {attention.map((tk) => (
                  <li key={tk._id}>
                    <Link to={`/ticket/${tk._id}`} className='list-row'>
                      <span className='mono muted'>{ticketNo(tk._id)}</span>
                      <div className='list-main'>
                        <strong>{tk.title || tk.description}</strong>
                        <span className='muted small'>{tk.user?.name} · {tk.assignedTo ? `Assigned to ${tk.assignedTo.name}` : 'Unassigned'}</span>
                      </div>
                      <SlaChip ticket={tk} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {admin && <TeamCard selfSolved={stats.selfSolved30d} />}

        {admin && stats.grievancesByStatus && (
          <section className='card'>
            <div className='card-head'>
              <h2>Grievances</h2>
              <Link to='/admin/grievances' className='small'>Open report</Link>
            </div>
            <Bars data={stats.grievancesByStatus} color='var(--ai)' />
            <p className='muted small' style={{ padding: '0 20px 18px' }}>
              {stats.messagesThisWeek} contact message{stats.messagesThisWeek === 1 ? '' : 's'} this week ·{' '}
              <Link to='/admin/messages'>Read messages</Link>
            </p>
          </section>
        )}

        <section className='card wide'>
          <div className='card-head'>
            <h2>{admin ? 'Latest tickets' : 'Your recent tickets'}</h2>
            <Link to='/tickets' className='small'>View all</Link>
          </div>
          {recent === null ? (
            <Loading />
          ) : recent.length === 0 ? (
            <EmptyState title='No tickets yet' action={<Link to='/new-ticket' className='btn btn-sm'>Raise your first ticket</Link>}>
              Something not working? Raise a ticket and support will pick it up.
            </EmptyState>
          ) : (
            <ul className='list'>
              {recent.map((tk) => (
                <li key={tk._id}>
                  <Link to={`/ticket/${tk._id}`} className='list-row'>
                    <span className='mono muted'>{ticketNo(tk._id)}</span>
                    <div className='list-main'>
                      <strong>{tk.title || tk.description}</strong>
                      <span className='muted small'>{tk.product} · {timeAgo(tk.createdAt)}</span>
                    </div>
                    <PriorityBadge priority={tk.priority} />
                    <StatusBadge status={tk.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
