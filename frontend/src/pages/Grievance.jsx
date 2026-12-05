import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { FiFlag, FiLock, FiEyeOff } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import { EmptyState, Loading, timeAgo } from '../components/ui'

// Raise a grievance privately and follow its status.
export default function Grievance() {
  const { user } = useSelector((state) => state.auth)
  const [tab, setTab] = useState('submit')
  const [grievances, setGrievances] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', anonymous: false })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (tab !== 'view') return
    setGrievances(null)
    api
      .get('/grievances')
      .then(({ data }) => setGrievances(data.data))
      .catch((err) => {
        toast.error(extractErrorMessage(err))
        setGrievances([])
      })
  }, [tab])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim()) return toast.error('Add a title and a description')
    setBusy(true)
    try {
      await api.post('/grievances', form)
      toast.success(
        form.anonymous
          ? 'Submitted anonymously. Only you can see that it is yours, under "My grievances".'
          : 'Grievance submitted. You can follow it under "My grievances".'
      )
      setForm({ title: '', description: '', anonymous: false })
      setTab('view')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='narrow'>
      <div className='page-head'>
        <div>
          <h1>Grievances</h1>
          <p>Raise a concern about the workplace, a process or how you were treated.</p>
        </div>
        {user.isAdmin && <Link to='/admin/grievances' className='btn btn-secondary'>Open grievance report</Link>}
      </div>

      <div className='seg' role='tablist'>
        <button role='tab' aria-selected={tab === 'submit'} onClick={() => setTab('submit')}>Raise a grievance</button>
        <button role='tab' aria-selected={tab === 'view'} onClick={() => setTab('view')}>
          {user.isAdmin ? 'All grievances' : 'My grievances'}
        </button>
      </div>

      {tab === 'submit' ? (
        <form className='card form-card' onSubmit={submit}>
          <p className='row small muted' style={{ gap: 8 }}>
            <FiLock /> {form.anonymous
              ? 'Admins will see what you write, but not who wrote it.'
              : 'Only you and the admins can see what you submit here.'}
          </p>
          <div className='field'>
            <label htmlFor='g-title'>Title</label>
            <input id='g-title' className='input' maxLength={120} value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder='e.g. Overtime not being recorded' />
          </div>
          <div className='field'>
            <label htmlFor='g-desc'>What happened?</label>
            <textarea id='g-desc' className='textarea' maxLength={2000} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder='Describe what happened, when, and what outcome you are hoping for.' />
          </div>
          <label className={`anon-toggle ${form.anonymous ? 'on' : ''}`}>
            <input type='checkbox' checked={form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} />
            <span>
              <strong><FiEyeOff aria-hidden='true' /> Submit anonymously</strong>
              <span className='muted small'>
                Your name isn't stored with it, not even in the database. You can still follow its status here.
                Avoid details in the text that would identify you if you want to stay anonymous.
              </span>
            </span>
          </label>
          <div className='row'>
            <span className='spacer' />
            <button className='btn' disabled={busy}>{busy ? 'Submitting...' : 'Submit grievance'}</button>
          </div>
        </form>
      ) : grievances === null ? (
        <Loading />
      ) : grievances.length === 0 ? (
        <div className='card'>
          <EmptyState icon={FiFlag} title='No grievances'>Anything you raise will appear here with its status.</EmptyState>
        </div>
      ) : (
        <div className='card item-list'>
          {grievances.map((g) => (
            <article key={g._id} className='item'>
              <div className='item-top'>
                <strong>{g.title}</strong>
                <span className={`badge gstatus-${g.status.replace(' ', '-')}`}>{g.status}</span>
                {g.anonymous && (
                  <span className='anon-tag' title={g.mine ? 'Only you can see that this is yours' : 'Sender is hidden'}>
                    <FiEyeOff aria-hidden='true' /> Anonymous{g.mine && user.isAdmin ? ' (yours)' : ''}
                  </span>
                )}
                <span className='spacer' />
                <span className='muted small'>
                  {timeAgo(g.createdAt)}
                  {user.isAdmin && g.user ? ` · ${g.user.name}` : ''}
                </span>
              </div>
              <p>{g.description}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
