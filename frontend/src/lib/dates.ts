/** Dates are plain `YYYY-MM-DD` strings so that time zones cannot shift them. */

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * The return date of a rental: one day from 1 March returns on 2 March.
 * The exact counting rule is still an open decision, so it lives only here.
 */
export const returnDate = addDays

export function today() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function formatDate(value: string) {
  const plain = value.length === 10
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: plain ? 'UTC' : undefined,
  }).format(new Date(value))
}
