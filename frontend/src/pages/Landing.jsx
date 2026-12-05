import { Link } from 'react-router-dom'
import { FiZap, FiClock, FiShield } from 'react-icons/fi'
import Logo from '../components/Logo'
import { PriorityBadge, StatusBadge } from '../components/ui'

const QUEUE = [
  { no: '#4F21AC', title: 'Wi-Fi down on 3rd floor', priority: 'urgent', status: 'open', sla: 'Due in 1h 12m', cls: 'sla-soon' },
  { no: '#4F2198', title: 'New joiner needs VPN access', priority: 'high', status: 'new', sla: 'Due in 6h 40m', cls: 'sla-ok' },
  { no: '#4F2183', title: 'Printer in room 204 jams', priority: 'medium', status: 'open', sla: 'Due in 19h', cls: 'sla-ok' },
  { no: '#4F2177', title: 'Payslip for November missing', priority: 'medium', status: 'closed', sla: 'Met SLA', cls: 'sla-done' },
]

export default function Landing() {
  return (
    <div className='landing'>
      <nav className='landing-nav'>
        <Logo />
        <span className='spacer' />
        <Link to='/login' className='btn btn-ghost'>Log in</Link>
        <Link to='/register' className='btn'>Create account</Link>
      </nav>

      <section className='landing-hero'>
        <div>
          <h1>Report it once. Know when it's fixed.</h1>
          <p className='lede'>
            The office help desk for IT, facilities and HR issues. Raise a ticket, follow every reply, and see the
            deadline support is working to.
          </p>
          <div className='row'>
            <Link to='/register' className='btn btn-lg'>Get started</Link>
            <Link to='/login' className='btn btn-secondary btn-lg'>I have an account</Link>
          </div>
        </div>

        <div className='queue-preview' aria-label='Example support queue'>
          <div className='queue-title'><span>Support queue</span><span>4 tickets</span></div>
          {QUEUE.map((t) => (
            <div className='queue-row' key={t.no}>
              <span className='mono'>{t.no}</span>
              <div>
                <strong>{t.title}</strong>
                <div className='row' style={{ marginTop: 4 }}>
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                </div>
              </div>
              <span className={`sla ${t.cls}`}>{t.sla}</span>
            </div>
          ))}
        </div>
      </section>

      <section className='landing-points'>
        <div className='card'>
          <FiZap />
          <h3>AI triage</h3>
          <p>Describe the problem in your own words. The desk suggests a category, a priority and a title, and shows how similar issues were solved.</p>
        </div>
        <div className='card'>
          <FiClock />
          <h3>Clear deadlines</h3>
          <p>Every ticket gets a response deadline based on its priority, from 4 hours for urgent issues to 3 days for small requests.</p>
        </div>
        <div className='card'>
          <FiShield />
          <h3>Private grievances</h3>
          <p>Workplace concerns go to admins only. You can follow the status of each one from your account.</p>
        </div>
      </section>
    </div>
  )
}
