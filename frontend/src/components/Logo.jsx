import { Link } from 'react-router-dom'

// Headset mark + wordmark.
export default function Logo({ light = false }) {
  return (
    <Link to='/' className={`logo ${light ? 'logo-light' : ''}`} aria-label='Office Support Desk home'>
      <svg width='28' height='28' viewBox='0 0 32 32' aria-hidden='true'>
        <rect width='32' height='32' rx='8' fill='#136F63' />
        <path d='M9 17a7 7 0 0 1 14 0v4h-3v-4a4 4 0 0 0-8 0v4H9z' fill='#fff' />
        <circle cx='23' cy='22' r='2.4' fill='#FDB022' />
      </svg>
      <span>Support Desk</span>
    </Link>
  )
}
