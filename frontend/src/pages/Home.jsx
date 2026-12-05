import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { FaQuestionCircle, FaTicketAlt, FaClipboardList } from 'react-icons/fa'

function Home() {
  const { user } = useSelector((state) => state.auth)

  return (
    <>
      <section className='heading'>
        <h1>{user ? `Hi ${user.name.split(' ')[0]}, what do you need help with?` : 'What do you need help with?'}</h1>
        <p>Raise an IT or office issue, follow its progress, or report a grievance.</p>
      </section>

      <Link to='/new-ticket' className='btn btn-reverse btn-block'>
        <FaQuestionCircle /> Create New Ticket
      </Link>

      <Link to='/tickets' className='btn btn-block'>
        <FaTicketAlt /> {user?.isAdmin ? 'View All Tickets' : 'View My Tickets'}
      </Link>

      {user?.isAdmin && (
        <Link to='/admin/grievances' className='btn btn-reverse btn-block'>
          <FaClipboardList /> Grievance Report
        </Link>
      )}
    </>
  )
}

export default Home
