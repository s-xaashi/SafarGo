import type { ReactNode } from 'react'
import type { Submission } from '../api'
import { formatDate } from '../lib/dates'
import { roleLabel } from '../lib/format'
import { Message, Status } from './ui'

/** Business users see their own; admins also get `actions` on pending ones. */
export function SubmissionList({ submissions, showBusiness, actions }: {
  submissions: Submission[]; showBusiness?: boolean; actions?: (s: Submission) => ReactNode
}) {
  const photos = ({ change: c }: Submission) => (c.kind === 'vehicle' || c.kind === 'offer' ? c.data.images : c.data.logoUrl ? [c.data.logoUrl] : [])
  if (!submissions.length) return <Message title="No submissions yet">Added and edited records are listed here with their approval status.</Message>
  return (
    <>
      <h2 className="sr-only">Submissions</h2>
      <ul className="submission-list">
        {submissions.map((s) => (
          <li key={s.id}>
            <header><h3>{s.title}</h3><Status value={s.status} /></header>
            <p>{showBusiness && `${s.businessName} (${roleLabel[s.businessRole]}), `}{formatDate(s.createdAt)}</p>
            <dl>{s.summary.map((c) => <div key={c.field}><dt>{c.field}</dt><dd>{c.from && <><del>{c.from}</del> </>}{c.to}</dd></div>)}</dl>
            {photos(s).length > 0 && (
              <ul className="thumbs">{photos(s).map((src, i) => <li key={i}><img src={src} alt={`Submitted photo ${i + 1}`} /></li>)}</ul>
            )}
            {s.status === 'pending' && actions && <div className="row">{actions(s)}</div>}
          </li>
        ))}
      </ul>
    </>
  )
}
