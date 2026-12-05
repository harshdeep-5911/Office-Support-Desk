import { FiCheckCircle } from 'react-icons/fi'

// Right-hand panel on login and register: a glimpse of the support queue.
export default function AuthAside() {
  return (
    <aside className='auth-side' aria-label='About the support desk'>
      <h2>One place for every office issue.</h2>
      <ul>
        <li><FiCheckCircle /> Raise a ticket in under a minute. AI suggests the category and priority.</li>
        <li><FiCheckCircle /> See exactly when support will respond, with a deadline on every ticket.</li>
        <li><FiCheckCircle /> Raise grievances privately. Only you and the admins can see them.</li>
      </ul>
    </aside>
  )
}
