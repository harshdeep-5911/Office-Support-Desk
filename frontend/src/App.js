import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Layout from './components/Layout'
import PrivateRoute from './components/PrivateRoute'
import AdminRoute from './components/AdminRoute'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import NewTicket from './pages/NewTicket'
import MyTickets from './pages/MyTickets'
import Ticket from './pages/Ticket'
import Help from './pages/Help'
import Grievance from './pages/Grievance'
import GrievanceReport from './pages/GrievanceReport'
import ContactMessages from './pages/ContactMessages'

// Logged-in people skip the landing, login and register pages.
function GuestOnly({ children }) {
  const { user } = useSelector((state) => state.auth)
  return user ? <Navigate to='/dashboard' replace /> : children
}

function App() {
  return (
    <>
      <Router>
        <Routes>
          <Route path='/' element={<GuestOnly><Landing /></GuestOnly>} />
          <Route path='/login' element={<GuestOnly><Login /></GuestOnly>} />
          <Route path='/register' element={<GuestOnly><Register /></GuestOnly>} />

          <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route path='/dashboard' element={<Dashboard />} />
            <Route path='/tickets' element={<MyTickets />} />
            <Route path='/new-ticket' element={<NewTicket />} />
            <Route path='/ticket/:ticketId' element={<Ticket />} />
            <Route path='/grievance' element={<Grievance />} />
            <Route path='/help' element={<Help />} />
            <Route path='/admin/grievances' element={<AdminRoute><GrievanceReport /></AdminRoute>} />
            <Route path='/admin/messages' element={<AdminRoute><ContactMessages /></AdminRoute>} />
          </Route>

          {/* old links from earlier versions */}
          <Route path='/final' element={<Navigate to='/tickets' replace />} />
          <Route path='/report' element={<Navigate to='/admin/grievances' replace />} />
          <Route path='*' element={<Navigate to='/' replace />} />
        </Routes>
      </Router>
      <ToastContainer position='bottom-right' autoClose={4000} hideProgressBar newestOnTop />
    </>
  )
}

export default App
