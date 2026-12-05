import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { FiDownload, FiSearch, FiFlag, FiEyeOff } from 'react-icons/fi'
import api from '../api'
import { extractErrorMessage } from '../utils'
import { downloadCsv, GRIEVANCE_STATUSES } from '../constants'
import { Avatar, EmptyState, Loading } from '../components/ui'

const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

// Admin view of every grievance: search, change status, export to CSV.
export default function GrievanceReport() {
  const [grievances, setGrievances] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(null)

  useEffect(() => {
    api
      .get('/grievances')
      .then(({ data }) => setGrievances(data.data))
      .catch((err) => {
        toast.error(extractErrorMessage(err))
        setGrievances([])
      })
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (grievances || []).filter(
      (g) =>
        (!status || g.status === status) &&
        (!q || [g.title, g.description, g.user?.name, g.user?.email, g.anonymous ? 'anonymous' : ''].some((v) => v?.toLowerCase().includes(q)))
    )
  }, [grievances, search, status])

  const counts = GRIEVANCE_STATUSES.map((s) => [s, (grievances || []).filter((g) => g.status === s).length])

  const changeStatus = async (id, newStatus) => {
    setSaving(id)
    try {
      const { data } = await api.put(`/grievances/${id}`, { status: newStatus })
      setGrievances((list) => list.map((g) => (g._id === id ? data.data : g)))
      toast.success(`Marked as ${newStatus}`)
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSaving(null)
    }
  }

  const exportCsv = () =>
    downloadCsv(
      `grievance-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Title', 'Description', 'Status', 'Raised by', 'Email', 'Submitted'],
      filtered.map((g) => [g.title, g.description, g.status, g.anonymous ? 'Anonymous' : g.user?.name, g.anonymous ? '' : g.user?.email, fmt(g.createdAt)])
    )

  if (!grievances) return <Loading />

  return (
    <>
      <div className='page-head'>
        <div>
          <h1>Grievance report</h1>
          <p>Every grievance raised in the office. Change a status from the table; employees see the update.</p>
        </div>
        <button className='btn btn-secondary' onClick={exportCsv} disabled={!filtered.length}>
          <FiDownload /> Export {filtered.length} to CSV
        </button>
      </div>

      <section className='card'>
        <div className='tabs' role='tablist'>
          <button role='tab' aria-selected={!status} onClick={() => setStatus('')}>
            All <span className='count'>{grievances.length}</span>
          </button>
          {counts.map(([s, n]) => (
            <button key={s} role='tab' aria-selected={status === s} onClick={() => setStatus(s)}>
              {s} <span className='count'>{n}</span>
            </button>
          ))}
        </div>
        <div className='toolbar'>
          <div className='input-wrap search'>
            <FiSearch className='lead-icon' />
            <input className='input with-icon' type='search' placeholder='Search title, description or person'
              value={search} onChange={(e) => setSearch(e.target.value)} aria-label='Search grievances' />
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon={FiFlag} title='Nothing to show'>No grievances match these filters.</EmptyState>
        ) : (
          <div className='table-wrap'>
            <table className='table'>
              <thead>
                <tr>
                  <th>Grievance</th>
                  <th>Raised by</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((g) => (
                  <tr key={g._id}>
                    <td>
                      <div className='t-title' style={{ maxWidth: 520 }}>
                        <strong>{g.title}</strong>
                        <span className='muted small' style={{ whiteSpace: 'pre-wrap' }}>{g.description}</span>
                      </div>
                    </td>
                    <td>
                      {g.anonymous ? (
                        <span className='anon-tag'><FiEyeOff aria-hidden='true' /> Anonymous</span>
                      ) : g.user ? (
                        <span className='person'><Avatar name={g.user.name} size={24} /> {g.user.name}</span>
                      ) : (
                        <span className='muted small'>Older entry</span>
                      )}
                    </td>
                    <td className='muted small' style={{ whiteSpace: 'nowrap' }}>{fmt(g.createdAt)}</td>
                    <td>
                      <select className='select' value={g.status} disabled={saving === g._id}
                        onChange={(e) => changeStatus(g._id, e.target.value)} aria-label={`Status of ${g.title}`}>
                        {GRIEVANCE_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
