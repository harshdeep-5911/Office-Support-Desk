import { Link } from 'react-router-dom'

function TicketItem({ ticket, showRequester = false }) {
  return (
    <div className={`ticket ${showRequester ? 'ticket-wide' : ''}`}>
      <div>{new Date(ticket.createdAt).toLocaleString('en-IN')}</div>
      {showRequester && <div>{ticket.user?.name || 'Unknown'}</div>}
      <div>{ticket.product}</div>
      <div className={`status status-${ticket.status}`}>{ticket.status}</div>
      <Link to={`/ticket/${ticket._id}`} className='btn btn-reverse btn-sm'>
        View
      </Link>
    </div>
  )
}

export default TicketItem
