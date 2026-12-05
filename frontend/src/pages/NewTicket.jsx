import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { FiZap, FiCheck, FiAlertCircle, FiBookOpen, FiThumbsUp } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import { TICKET_CATEGORIES } from '../constants'
import BackButton from '../components/BackButton'
import { PriorityBadge, ticketNo } from '../components/ui'

const PRIORITIES = [
  { value: 'low', label: 'Low', sla: '3 days' },
  { value: 'medium', label: 'Medium', sla: '24 hours' },
  { value: 'high', label: 'High', sla: '8 hours' },
  { value: 'urgent', label: 'Urgent', sla: '4 hours' },
]

export default function NewTicket() {
  const { user } = useSelector((state) => state.auth)
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', product: TICKET_CATEGORIES[0], priority: 'medium', description: '' })
  const [ai, setAi] = useState(null)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiUsed, setAiUsed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [similar, setSimilar] = useState([])

  // As the person types, look for solved tickets about the same problem and show how they were fixed.
  const searchText = `${form.title} ${form.description}`.trim()
  useEffect(() => {
    if (searchText.length < 20) return setSimilar([])
    let cancelled = false
    const t = setTimeout(() => {
      api
        .get('/tickets/similar', { params: { q: searchText.slice(0, 300) } })
        .then(({ data }) => !cancelled && setSimilar(data))
        .catch(() => {})
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [searchText])

  const fixedIt = async (s) => {
    try {
      await api.post('/tickets/self-solved', { ticketId: s._id })
    } catch {
      /* counting it is optional */
    }
    toast.success("Glad that sorted it. No ticket needed.")
    navigate('/dashboard')
  }

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setError('')
  }

  const suggest = async () => {
    if (form.description.trim().length < 15) return toast.info('Describe the issue in a sentence or two first.')
    setAiBusy(true)
    try {
      const { data } = await api.post('/ai/triage', { description: form.description })
      setAi(data)
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setAiBusy(false)
    }
  }

  const applySuggestion = () => {
    setForm((f) => ({ ...f, product: ai.category, priority: ai.priority, title: f.title || ai.title }))
    setAiUsed(true)
    toast.success('Suggestion applied. You can still change anything.')
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.description.trim()) return setError('Describe the issue so support knows what to fix.')
    setBusy(true)
    try {
      const { data } = await api.post('/tickets', { ...form, aiAssisted: aiUsed })
      toast.success(`Ticket ${ticketNo(data._id)} created${data.assignedTo ? ` and sent to ${data.assignedTo.name}` : ''}`)
      navigate(`/ticket/${data._id}`)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <BackButton />
      <div className='page-head'>
        <div>
          <h1>New ticket</h1>
          <p>Tell support what's wrong. The more detail, the faster the fix.</p>
        </div>
      </div>

      <div className='new-grid'>
        <form className='card form-card' onSubmit={onSubmit} noValidate>
          {error && (
            <div className='form-error' role='alert'>
              <FiAlertCircle /> {error}
            </div>
          )}
          <div className='field'>
            <label htmlFor='description'>What's the problem?</label>
            <textarea id='description' className='textarea' maxLength={2000} value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder='e.g. My laptop shows a blue screen every time I connect the external monitor in room 204. Started this morning.' />
            <span className='hint'>Mention the device, room or app, and when it started.</span>
          </div>
          {similar.length > 0 && (
            <section className='solved-box' aria-live='polite' aria-label='Similar problems solved before'>
              <div className='solved-head'>
                <FiBookOpen aria-hidden='true' /> Solved before. One of these might fix it right away.
              </div>
              {similar.map((s) => (
                <article key={s._id} className='solved-item'>
                  <div className='row' style={{ gap: 8 }}>
                    {user.isAdmin ? (
                      <Link to={`/ticket/${s._id}`} target='_blank'><strong>{s.title}</strong></Link>
                    ) : (
                      <strong>{s.title}</strong>
                    )}
                    <span className='muted small'>· {s.product}</span>
                  </div>
                  {s.resolution ? (
                    <>
                      <p><span className='muted'>Fix:</span> {s.resolution}</p>
                      <button type='button' className='btn btn-secondary btn-sm' onClick={() => fixedIt(s)}>
                        <FiThumbsUp /> This fixed it
                      </button>
                    </>
                  ) : (
                    <p className='muted small'>Support solved this one, but didn't note how.</p>
                  )}
                </article>
              ))}
            </section>
          )}
          <div className='field'>
            <label htmlFor='title'>Short title <span className='muted'>(optional)</span></label>
            <input id='title' className='input' maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)}
              placeholder='e.g. Blue screen with external monitor' />
          </div>
          <div className='two'>
            <div className='field'>
              <label htmlFor='product'>Category</label>
              <select id='product' className='select' value={form.product} onChange={(e) => set('product', e.target.value)}>
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className='field'>
              <label>Raised by</label>
              <input className='input' value={`${user.name} (${user.email})`} disabled />
            </div>
          </div>
          <fieldset className='field' style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className='label' style={{ marginBottom: 6 }}>Priority</legend>
            <div className='prio-pick'>
              {PRIORITIES.map((p) => (
                <label key={p.value} className={form.priority === p.value ? 'on' : ''}>
                  <input type='radio' name='priority' value={p.value} checked={form.priority === p.value}
                    onChange={() => set('priority', p.value)} />
                  <PriorityBadge priority={p.value} />
                  <small>Response within {p.sla}</small>
                </label>
              ))}
            </div>
          </fieldset>
          <div className='row'>
            <span className='spacer' />
            <Link to='/tickets' className='btn btn-ghost'>Cancel</Link>
            <button className='btn' disabled={busy}>{busy ? 'Creating...' : 'Create ticket'}</button>
          </div>
        </form>

        <aside className='ai-panel' aria-label='AI triage'>
          <h2>
            <FiZap /> AI triage
          </h2>
          <p className='small muted'>
            Once you've described the problem, get a suggested category, priority and title.
          </p>
          <button type='button' className='btn btn-ai' onClick={suggest} disabled={aiBusy}>
            <FiZap /> {aiBusy ? 'Reading your description...' : ai ? 'Suggest again' : 'Suggest details'}
          </button>

          {ai && (
            <div className='ai-result'>
              <dl>
                <dt>Category</dt>
                <dd>{ai.category}</dd>
                <dt>Priority</dt>
                <dd><PriorityBadge priority={ai.priority} /></dd>
                <dt>Title</dt>
                <dd>{ai.title}</dd>
              </dl>
              {ai.suggestion && <div className='tip'><strong>Try first:</strong> {ai.suggestion}</div>}
              <button type='button' className='btn btn-secondary btn-sm' onClick={applySuggestion}>
                <FiCheck /> Use these details
              </button>
              <span className='hint'>
                {ai.source === 'gemini' ? `Suggested by Gemini (${ai.model})` : 'Suggested by keyword rules. Add GEMINI_API_KEY for AI suggestions.'}
              </span>
            </div>
          )}

        </aside>
      </div>
    </>
  )
}
