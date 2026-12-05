import { useNavigate } from 'react-router-dom'
import { FiArrowLeft } from 'react-icons/fi'

const BackButton = ({ label = 'Back' }) => {
  const navigate = useNavigate()
  return (
    <button className='btn btn-ghost btn-sm back-btn' onClick={() => navigate(-1)}>
      <FiArrowLeft /> {label}
    </button>
  )
}

export default BackButton
