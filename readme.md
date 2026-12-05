# Office Support Desk

An office help desk where employees raise IT and facilities tickets, and the support team resolves them on deadlines. Tickets are triaged by AI, go automatically to the least busy agent, and are escalated if their deadline passes. Before someone raises a ticket, they're shown how similar problems were already fixed. The app also covers anonymous grievances and a help centre.

**Stack:** React 18, Redux Toolkit, React Router, Recharts · Node.js, Express, MongoDB (Mongoose) · JWT auth · Google Gemini API · Nodemailer

## Why each feature exists

Every feature answers a real office problem:

| Problem | Feature |
| --- | --- |
| People raise the same issue over and over ("Wi-Fi not working", "forgot password") | **Similar solved tickets:** while someone types, matching solved tickets appear with how they were fixed. "This fixed it" closes the form, and the dashboard counts tickets avoided this way. |
| Tickets sit untouched and nobody notices | **SLA deadlines with auto-escalation:** each priority has a deadline. An hourly job flags overdue tickets, escalates them to admins by email and assigns them if nobody has them. |
| An admin hands out every ticket by hand, and some agents get overloaded | **Auto-assignment:** each new ticket goes to the agent with the fewest open tickets, preferring specialists in that category. |
| Staff keep checking the app, or walking over to IT, to ask "any update?" | **Email updates:** an email goes out when a ticket is assigned, gets a reply, is resolved (with the fix) or is escalated. |
| People don't report harassment or a bad manager when their name is attached | **Anonymous grievances:** the sender's identity isn't stored at all, yet they can still follow the status. |
| Filling in category and priority is slow, and often wrong | **AI triage (Gemini):** suggests category, priority, a title and self-help steps from the description. Falls back to keyword rules without an API key. |

## Features in detail

### Similar solved tickets
- When support resolves a ticket, they write **how it was fixed** as steps anyone could follow, without personal details.
- On the New Ticket form, the title and description are searched (debounced) against closed tickets using a weighted **MongoDB text index** on title, description and resolution. The top 3 are shown, preferring tickets with a written fix.
- **Privacy:** employees only see a past ticket's title, category and fix, never another person's description. Admins see the full ticket.
- "This fixed it" stores a `SelfSolved` record, so the dashboard can show *"N problems solved from past fixes in the last 30 days, with no ticket raised"*.

### SLA deadlines and auto-escalation
- **Deadlines by priority:** urgent 4h · high 8h · medium 24h · low 3 days (`SLA_HOURS` in `backend/models/ticketModel.js`). The deadline is recalculated when an admin changes the priority.
- `backend/utils/slaJob.js` runs on start-up and then every `SLA_CHECK_MINUTES` (default 60). For each open ticket past its deadline, **exactly once**, it:
  - sets `escalatedAt` and adds an "escalated" entry to the ticket's timeline;
  - auto-assigns the ticket if it was unassigned;
  - emails all admins one summary of the escalated tickets.
- In the UI, overdue tickets show a red row, an "Overdue 3h 20m" chip and an "Escalated" tag. The dashboard shows overdue and escalated counts and the percentage resolved on time.

### Auto-assignment to the least busy agent
- Agents are admins. On the dashboard's **Support team** card, admins see each agent's open tickets and can tick the categories each agent specialises in (none ticked means any category).
- **Choosing an agent** (`backend/utils/agents.js`):
  1. Candidates are specialists in the ticket's category; if there are none, generalists; failing that, any agent.
  2. The candidate with the fewest open tickets gets it. Ties go to whoever received fewer tickets in the last 24 hours.
  3. An agent is never assigned their own ticket.
- The assignment is logged on the timeline ("Automatically assigned to Asha, the least busy agent for this category"). Admins can still reassign by hand.

### Email updates
| Event | Who gets an email |
| --- | --- |
| Ticket assigned (automatically or by hand) | The agent, and the requester if someone else made the change |
| Support replies | The requester |
| Requester replies | The assigned agent |
| Ticket resolved | The requester, including how it was fixed |
| SLA escalation | All admins (one summary email) |

- Sent with Nodemailer over any SMTP server (Gmail, Outlook, Mailtrap…).
- **Without SMTP settings, emails are printed to the server console** (`[mail] to …`), so development needs no mail server.
- Sending never blocks or fails the request, and user text is HTML-escaped in emails.

### Anonymous grievances
- With "Submit anonymously" ticked, the grievance is stored **without the user id**. Instead it stores `reporterKey = HMAC-SHA256(secret, userId)`.
- The sender's "My grievances" list finds their own grievances by recomputing the key. Admins, the CSV export and anyone reading the database see only "Anonymous".
- `reporterKey` is `select: false` in the schema and stripped from every response, so it never reaches the browser.

### AI triage
- `POST /api/ai/triage` sends the description to Gemini with a **JSON response schema**, so it can only return a valid category and priority, plus a title and a self-help suggestion.
- The employee's text is wrapped and treated only as data, never as instructions (protection against prompt injection).
- If there's no key, the API errors or the request times out (15s), it falls back to keyword rules, so ticket creation never depends on the AI.

### Everything else
- **Accounts:** register and log in (bcrypt-hashed passwords, 30-day JWT).
- **Ticket timeline:** messages, status, priority, assignment and escalation history.
- **Staff replies:** a reply marks the first-response time and moves a new ticket to "open".
- **Dashboard (Recharts):** tickets opened and closed over 14 days, open tickets by priority and category, average resolution and first-reply times, and SLA met %.
- **Ticket list:** filter by status, priority, category and overdue, plus search. Admins can switch between all tickets, assigned to me, unassigned and raised by me.
- **Grievance report (admins):** search, change status and export to CSV.
- **Help centre:** FAQ, plus a contact form whose messages admins read in an inbox.

## Roles

| | Employee | Admin / support agent |
| --- | --- | --- |
| Tickets | Raise, reply, close and reopen their own | All tickets; change status and priority, assign, write the fix |
| Similar tickets | See title, category and fix | See the full ticket |
| Grievances | Submit (optionally anonymously) and track their own | View all, change status, export CSV |
| Dashboard | Their own numbers | Whole desk, support team workload, self-solved count |

Admins are users whose email is in `ADMIN_EMAILS` (or who have `isAdmin: true` in the database). Log out and back in after adding an email.

## Getting started

You need **Node.js 18+** and **MongoDB**: local, or a free MongoDB Atlas cluster.

1. **Install packages**
   ```bash
   npm install
   npm install --prefix frontend
   ```

2. **Configure:** copy `backend/.env.example` to `backend/.env` and fill it in (see the table below). At minimum set `MONGO_URI`, `JWT_SECRET` and `ADMIN_EMAILS`.

3. **Run**
   ```bash
   npm run dev          # API on http://localhost:5001, React on http://localhost:3000
   ```

### Environment variables (`backend/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Long random string used to sign logins (also the default key for anonymous grievances) |
| `ADMIN_EMAILS` | yes, for admins | Comma-separated emails of support staff / admins |
| `PORT`, `NODE_ENV` | no | Default `5001`, `development` |
| `GEMINI_API_KEY` | no | Free key from [Google AI Studio](https://aistudio.google.com/apikey). Without it, triage uses keyword rules |
| `GEMINI_MODEL` | no | Default `gemini-3.5-flash-lite` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | no | Email sending. Without `SMTP_HOST`, emails are printed to the console. For Gmail use `smtp.gmail.com`, port `465` and an [app password](https://myaccount.google.com/apppasswords) |
| `APP_URL` | no | Used for links in emails. Default `http://localhost:3000` |
| `SLA_CHECK_MINUTES` | no | How often overdue tickets are checked. Default `60` |
| `GRIEVANCE_SECRET` | no | Separate key for anonymous grievance hashes. Defaults to `JWT_SECRET`; changing it later means people can't find their earlier anonymous grievances |

`.env` files are git-ignored. Only `backend/.env.example`, which holds placeholders, is committed.

### Try the full flow

1. Register two accounts: one whose email is in `ADMIN_EMAILS` (the agent) and one that isn't (the employee).
2. **Employee:** raise a ticket ("Wi-Fi keeps disconnecting on my laptop"). Click **Suggest details** for AI triage. The ticket is auto-assigned to the agent.
3. **Agent:** open the ticket, reply, then **Mark resolved** and write how it was fixed.
4. **Employee:** start a new ticket describing a similar problem. The **Solved before** box shows the fix, with **This fixed it**.
5. **SLA:** set `SLA_CHECK_MINUTES=1` and raise an urgent ticket. Once its deadline passes it's escalated and the admins are emailed. To see it sooner, move the ticket's `dueAt` into the past in the database.
6. **Grievance:** submit one anonymously. The admin's grievance report shows "Anonymous", and the employee still sees it under "My grievances".

## API

All routes except register, login and the contact form need `Authorization: Bearer <token>`.

| Method | Route | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/users` | Public | Register |
| POST | `/api/users/login` | Public | Log in |
| GET | `/api/users/me` | Logged in | |
| GET | `/api/users/agents` | Admin | Agents with categories and open-ticket count |
| PUT | `/api/users/agents/:id` | Admin | `{ categories: [] }`, used by auto-assignment |
| GET | `/api/tickets` | Logged in | `?scope=mine\|all\|assigned\|unassigned&status=&priority=&category=&q=&overdue=true` |
| POST | `/api/tickets` | Logged in | Creates the ticket and auto-assigns it |
| GET | `/api/tickets/similar?q=` | Logged in | Up to 3 similar solved tickets with their fixes |
| POST | `/api/tickets/self-solved` | Logged in | `{ ticketId }`, records a ticket avoided |
| GET / DELETE | `/api/tickets/:id` | Owner or admin | |
| PUT | `/api/tickets/:id` | Owner or admin | Owner: close or reopen. Admin: `status`, `priority`, `assignedTo`, `resolution` |
| GET / POST | `/api/tickets/:id/notes` | Owner or admin | Replies (admins' replies are staff replies) |
| POST | `/api/ai/triage` | Logged in | `{ description }` → category, priority, title, suggestion, similar tickets |
| GET | `/api/stats` | Logged in | Dashboard numbers (whole desk for admins) |
| GET / POST | `/api/grievances` | Logged in | POST `{ title, description, anonymous }`. GET returns your own, or all for admins |
| PUT | `/api/grievances/:id` | Admin | `{ status }` |
| POST / GET | `/api/contact` | Public / Admin | Contact form / inbox |

## Project structure

```
backend/
  server.js              loads backend/.env, mounts routes, starts the SLA job
  models/                User, Ticket, Note, Grievance, Help, SelfSolved
  controllers/ routes/   one pair per resource (tickets, notes, users, grievances, ai, stats, contact)
  middleware/            protect (JWT), admin check, error handler
  utils/
    agents.js            agent list, workload, least-busy picker
    slaJob.js            hourly overdue check and escalation
    similar.js           text search for similar solved tickets
    notify.js mailer.js  ticket emails (SMTP or console)
    migrations.js        start-up fixes for older data and indexes
frontend/src/
  pages/                 Dashboard, MyTickets, NewTicket, Ticket, Grievance, GrievanceReport, ...
  components/            Layout, TeamCard, ui (badges, SLA chip, avatars), route guards
  api.js                 axios instance that adds the login token
```

## Security notes

- Passwords are hashed with bcrypt. Logins are JWTs, and every protected route checks the user still exists.
- Employees can only read and change their own tickets and grievances, and only admins can assign tickets or write resolutions. These checks are enforced on the server, not just hidden in the UI.
- Request bodies are size-limited. Search input is regex-escaped, and email content is HTML-escaped.
- Secrets live only in `backend/.env`, which is git-ignored.

## Credits

The ticket and login base started from Brad Traversy's MIT-licensed [Support Desk](https://github.com/bradtraversy/support-desk) course project. Everything else was added on top of it: the office categories, AI triage, SLA and escalation, auto-assignment, similar-ticket suggestions, email updates, grievances (including anonymous ones), the dashboard, admin roles and the contact inbox.
