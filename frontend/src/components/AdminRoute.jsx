import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

// Only for admins (see ADMIN_EMAILS in backend/.env). Others are sent home.
const AdminRoute = ({ children }) => {
  const { user } = useSelector((state) => state.auth)
  if (!user) return <Navigate to='/login' />
  if (!user.isAdmin) return <Navigate to='/' />
  return children
}

export default AdminRoute
