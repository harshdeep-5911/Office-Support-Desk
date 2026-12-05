import { FaSignInAlt, FaSignOutAlt, FaUser } from 'react-icons/fa'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { logout } from '../features/auth/authSlice'

function Header() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)

  const onLogout = () => {
    dispatch(logout())
    navigate('/')
  }

  return (
    <header className='header'>
      <div className='logo'>
        <Link to='/'>Office Support Desk</Link>
      </div>
      <ul>
        {user && (
          <li>
            <Link to='/tickets'>{user.isAdmin ? 'Tickets' : 'My Tickets'}</Link>
          </li>
        )}
        <li>
          <Link to='/grievance'>Grievances</Link>
        </li>
        {user?.isAdmin && (
          <>
            <li>
              <Link to='/admin/grievances'>Grievance Report</Link>
            </li>
            <li>
              <Link to='/admin/messages'>Messages</Link>
            </li>
          </>
        )}
        <li>
          <Link to='/help'>Help</Link>
        </li>
        {user ? (
          <li>
            <button className='btn' onClick={onLogout}>
              <FaSignOutAlt /> Logout
            </button>
          </li>
        ) : (
          <>
            <li>
              <Link to='/login'>
                <FaSignInAlt /> Login
              </Link>
            </li>
            <li>
              <Link to='/register'>
                <FaUser /> Register
              </Link>
            </li>
          </>
        )}
      </ul>
    </header>
  )
}

export default Header
