const nodemailer = require('nodemailer')

// Sends email through the SMTP server in backend/.env. Without SMTP_HOST, emails are printed
// to the console instead, so the app works the same in development.
let transport
const getTransport = () => {
  if (transport !== undefined) return transport
  transport = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      })
    : null
  return transport
}

const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Never throws: a failed email must not fail the request that triggered it.
async function sendMail({ to, subject, lines, link }) {
  const recipients = [].concat(to).filter(Boolean)
  if (!recipients.length) return
  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '')
  const url = link ? `${appUrl}${link}` : appUrl
  const text = [...lines, '', `Open: ${url}`].join('\n')
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#101828">
${lines.map((l) => `<p style="margin:0 0 12px;white-space:pre-wrap">${escapeHtml(l)}</p>`).join('\n')}
<p><a href="${escapeHtml(url)}" style="display:inline-block;background:#136F63;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none">Open in Support Desk</a></p>
</div>`

  const t = getTransport()
  if (!t) {
    console.log(`[mail] to ${recipients.join(', ')}: ${subject}`.gray)
    return
  }
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: recipients.join(', '),
      subject,
      text,
      html,
    })
  } catch (err) {
    console.warn(`[mail] could not send "${subject}": ${err.message}`.red)
  }
}

module.exports = { sendMail }
