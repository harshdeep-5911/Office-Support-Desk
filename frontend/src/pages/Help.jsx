import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { FiSend } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'

const FAQ = [
  ['How do I report an IT or office problem?', 'Choose "New ticket", describe the problem and pick a category and priority. AI triage can fill these in for you.'],
  ['How fast will support respond?', 'Each priority has a deadline: urgent 4 hours, high 8 hours, medium 24 hours, low 3 days. You can see the time left on every ticket.'],
  ['How do I follow up on a ticket?', 'Open the ticket from "Tickets" and add a note. Replies from support appear in the same conversation.'],
  ['Can I close my own ticket?', 'Yes. Open it and choose "Close ticket" once the problem is solved. You can reopen it if it comes back.'],
  ['Who can see my grievances?', 'Only you and the admins. You can follow each one’s status under Grievances.'],
]

export default function Help() {
  const { user } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', message: '' })
  const [sending, setSending] = useState(false)
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.message.trim()) return toast.error('Enter your name and a message')
    setSending(true)
    try {
      const { data } = await api.post('/contact', form)
      toast.success(data.message)
      setForm({ ...form, message: '' })
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className='page-head'>
        <div>
          <h1>Help centre</h1>
          <p>Answers to common questions, or send a message to the support team.</p>
        </div>
      </div>
      <div className='help-grid'>
        <section className='card faq' aria-label='Frequently asked questions'>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <form className='card form-card' onSubmit={onSubmit}>
          <div>
            <h2>Contact support</h2>
            <p className='muted small' style={{ marginTop: 4 }}>
              For a specific problem, a <Link to='/new-ticket'>ticket</Link> is faster. Use this for anything else.
            </p>
          </div>
          <div className='field'>
            <label htmlFor='c-name'>Name</label>
            <input id='c-name' name='name' className='input' maxLength={80} value={form.name} onChange={update} />
          </div>
          <div className='field'>
            <label htmlFor='c-email'>Email</label>
            <input id='c-email' name='email' type='email' className='input' value={form.email} onChange={update} />
          </div>
          <div className='field'>
            <label htmlFor='c-msg'>Message</label>
            <textarea id='c-msg' name='message' className='textarea' maxLength={2000} value={form.message} onChange={update} />
          </div>
          <button className='btn' disabled={sending}>
            <FiSend /> {sending ? 'Sending...' : 'Send message'}
          </button>
        </form>
      </div>
    </>
  )
}
