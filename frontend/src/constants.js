// Must match TICKET_CATEGORIES in backend/models/ticketModel.js
export const TICKET_CATEGORIES = [
  'Computer & Laptop',
  'Network & Wi-Fi',
  'Software & Access',
  'Printer & Equipment',
  'Facilities',
  'HR & Payroll',
  'Other',
]

export const GRIEVANCE_STATUSES = ['New', 'In Progress', 'Closed']

// Builds a CSV file and downloads it. Values are quoted so commas and
// line breaks inside text don't break the columns.
export function downloadCsv(filename, header, rows) {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
