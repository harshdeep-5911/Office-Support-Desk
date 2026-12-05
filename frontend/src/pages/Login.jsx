import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { FiAlertCircle, FiMail } from 'react-icons/fi'
import { login } from '../features/auth/authSlice'
import Logo from '../components/Logo'
import AuthAside from '../components/AuthAside'
import { PasswordField } from '../components/ui'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const onSubmit = (e) => {
    e.preventDefault()
    if (!form.email || !form.password) return setError('Enter your email and password.')
    setBusy(true)
    dispatch(login(form))
      .unwrap()
      .then((user) => {
        toast.success(`Welcome back, ${user.name.split(' ')[0]}`)
        navigate('/dashboard')
      })
      .catch((msg) => setError(msg))
      .finally(() => setBusy(false))
  }

  return (
    <div className='auth'>
      <div className='auth-form'>
        <form className='auth-card' onSubmit={onSubmit} noValidate>
          <Logo />
          <div>
            <h1>Log in</h1>
            <p className='sub'>Use the email you registered with.</p>
          </div>
          {error && (
            <div className='form-error' role='alert'>
              <FiAlertCircle /> {error}
            </div>
          )}
          <div className='field'>
            <label htmlFor='email'>Email</label>
            <div className='input-wrap'>
              <FiMail className='lead-icon' />
              <input id='email' name='email' type='email' className='input with-icon' autoComplete='email'
                value={form.email} onChange={update} placeholder='you@company.com' />
            </div>
          </div>
          <PasswordField id='password' name='password' label='Password' autoComplete='current-password'
            value={form.password} onChange={update} />
          <button className='btn btn-lg btn-block' disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
          <p className='auth-switch'>
            New here? <Link to='/register'>Create an account</Link>
          </p>
        </form>
      </div>
      <AuthAside />
    </div>
  )
}
