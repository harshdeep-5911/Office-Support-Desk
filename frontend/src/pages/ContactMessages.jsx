import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { FiMail } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import { Avatar, EmptyState, Loading, dateTime } from '../components/ui'

// Admin inbox for messages sent from the Help centre's contact form.
export default function ContactMessages() {
  const [messages, setMessages] = useState(null)

  useEffect(() => {
    api
      .get('/contact')
      .then(({ data }) => setMessages(data.data))
      .catch((err) => {
        toast.error(extractErrorMessage(err))
        setMessages([])
      })
  }, [])

  if (!messages) return <Loading />

  return (
    <div className='narrow'>
      <div className='page-head'>
        <div>
          <h1>Contact messages</h1>
          <p>Sent from the Help centre. Reply by email.</p>
        </div>
      </div>
      {messages.length === 0 ? (
        <div className='card'>
          <EmptyState icon={FiMail} title='Inbox is empty'>New messages from the contact form will show up here.</EmptyState>
        </div>
      ) : (
        <div className='card item-list'>
          {messages.map((m) => (
            <article key={m._id} className='item'>
              <div className='item-top'>
                <Avatar name={m.name || '?'} size={28} />
                <strong>{m.name || 'Anonymous'}</strong>
                {m.email && <a href={`mailto:${m.email}?subject=Re: your message to support`} className='small'>{m.email}</a>}
                <span className='spacer' />
                <span className='muted small'>{dateTime(m.createdAt)}</span>
              </div>
              <p>{m.message}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
