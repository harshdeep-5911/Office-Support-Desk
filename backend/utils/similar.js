const Ticket = require('../models/ticketModel')

// Closed tickets that look like the text someone is typing, best match first, preferring ones
// where support wrote down the fix. Regular users only see the title, category and fix, never
// another person's description.
async function findSimilarSolved(text, { isAdmin, limit = 3 } = {}) {
  const query = String(text || '').trim().slice(0, 300)
  if (query.length < 10) return []
  let found
  try {
    found = await Ticket.find(
      { $text: { $search: query }, status: 'closed' },
      { score: { $meta: 'textScore' }, title: 1, description: 1, product: 1, resolution: 1, resolvedAt: 1 }
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(20)
      .lean()
  } catch {
    return [] // text index still building
  }
  // A written fix is what makes a match useful, so those count for more.
  const rank = (t) => t.score + (t.resolution ? 0.5 : 0)
  const best = found.filter((t) => t.score >= 0.6).sort((a, b) => rank(b) - rank(a)).slice(0, limit)
  return best.map((t) => ({
    _id: t._id,
    title: t.title || (isAdmin ? t.description.slice(0, 80) : t.product),
    product: t.product,
    resolution: t.resolution || '',
    resolvedAt: t.resolvedAt,
    ...(isAdmin ? { description: t.description } : {}),
  }))
}

module.exports = { findSimilarSolved }
