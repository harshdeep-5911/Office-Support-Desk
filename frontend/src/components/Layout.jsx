import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  FiGrid, FiInbox, FiPlusCircle, FiFlag, FiHelpCircle, FiBarChart2, FiMail, FiLogOut, FiMenu, FiX,
} from 'react-icons/fi'
import { logout } from '../features/auth/authSlice'
import { Avatar } from './ui'
import Logo from './Logo'

const MAIN = [
  { to: '/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/tickets', label: 'Tickets', icon: FiInbox },
  { to: '/new-ticket', label: 'New ticket', icon: FiPlusCircle },
  { to: '/grievance', label: 'Grievances', icon: FiFlag },
  { to: '/help', label: 'Help centre', icon: FiHelpCircle },
]
const ADMIN = [
  { to: '/admin/grievances', label: 'Grievance report', icon: FiBarChart2 },
  { to: '/admin/messages', label: 'Contact messages', icon: FiMail },
]

// App frame for logged-in pages: dark sidebar on the left, page content on the right.
export default function Layout() {
  const { user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [location.pathname])

  const onLogout = () => {
    dispatch(logout())
    navigate('/')
  }

  const link = ({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} className='side-link'>
      <Icon aria-hidden='true' /> {label}
    </NavLink>
  )

  return (
    <div className='shell'>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label='Main navigation'>
        <div className='side-top'>
          <Logo light />
          <button className='icon-btn side-close' onClick={() => setOpen(false)} aria-label='Close menu'>
            <FiX />
          </button>
        </div>
        <nav className='side-nav'>{MAIN.map(link)}</nav>
        {user?.isAdmin && (
          <>
            <div className='side-label'>Support team</div>
            <nav className='side-nav'>{ADMIN.map(link)}</nav>
          </>
        )}
        <div className='side-user'>
          <Avatar name={user?.name} size={34} />
          <div className='side-user-text'>
            <strong>{user?.name}</strong>
            <span>{user?.isAdmin ? 'Support agent' : 'Employee'}</span>
          </div>
          <button className='icon-btn' onClick={onLogout} aria-label='Log out' title='Log out'>
            <FiLogOut />
          </button>
        </div>
      </aside>
      {open && <div className='scrim' onClick={() => setOpen(false)} />}

      <div className='main'>
        <header className='topbar'>
          <button className='icon-btn menu-btn' onClick={() => setOpen(true)} aria-label='Open menu'>
            <FiMenu />
          </button>
          <Logo />
        </header>
        <main className='page' id='main'>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
