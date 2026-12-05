import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { FiAlertCircle, FiCheck, FiCircle } from 'react-icons/fi'
import { register } from '../features/auth/authSlice'
import Logo from '../components/Logo'
import AuthAside from '../components/AuthAside'
import { PasswordField } from '../components/ui'

const RULES = [
  ['8+ characters', (p) => p.length >= 8],
  ['A letter', (p) => /[A-Za-z]/.test(p)],
  ['A number', (p) => /\d/.test(p)],
]

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', password2: '' })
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
    if (!form.name.trim()) return setError('Enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(form.email.trim())) return setError('Enter a valid email address.')
    if (!RULES.every(([, test]) => test(form.password))) return setError('Use at least 8 characters with a letter and a number.')
    if (form.password !== form.password2) return setError("Passwords don't match.")

    setBusy(true)
    dispatch(register({ name: form.name.trim(), email: form.email.trim(), password: form.password }))
      .unwrap()
      .then((user) => {
        toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}!`)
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
            <h1>Create your account</h1>
            <p className='sub'>For raising tickets and grievances at your office.</p>
          </div>
          {error && (
            <div className='form-error' role='alert'>
              <FiAlertCircle /> {error}
            </div>
          )}
          <div className='field'>
            <label htmlFor='name'>Full name</label>
            <input id='name' name='name' className='input' autoComplete='name' value={form.name} onChange={update} />
          </div>
          <div className='field'>
            <label htmlFor='email'>Work email</label>
            <input id='email' name='email' type='email' className='input' autoComplete='email' value={form.email}
              onChange={update} placeholder='you@company.com' />
          </div>
          <div>
            <PasswordField id='password' name='password' label='Password' autoComplete='new-password'
              value={form.password} onChange={update} />
            <div className='row small' style={{ marginTop: 6, gap: 14 }}>
              {RULES.map(([label, test]) => {
                const ok = test(form.password)
                return (
                  <span key={label} className='row' style={{ gap: 4, color: ok ? 'var(--ok)' : 'var(--muted)' }}>
                    {ok ? <FiCheck /> : <FiCircle />} {label}
                  </span>
                )
              })}
            </div>
          </div>
          <PasswordField id='password2' name='password2' label='Confirm password' autoComplete='new-password'
            value={form.password2} onChange={update} />
          <button className='btn btn-lg btn-block' disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
          <p className='auth-switch'>
            Already registered? <Link to='/login'>Log in</Link>
          </p>
        </form>
      </div>
      <AuthAside />
    </div>
  )
}
