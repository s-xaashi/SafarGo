import { Star } from 'lucide-react'
import { useId, useState } from 'react'
import { api, type VehicleReview, type VehicleReviews } from '../api'
import { formatDate } from '../lib/dates'
import { plural } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { useSession } from '../state/session'
import { Async, Dialog, Field, Form, Picture } from './ui'

const PREVIEW_COUNT = 3
/** Longer texts are cut off in the preview, so the full window is offered. */
const PREVIEW_LENGTH = 130

export function RatingField({ max, value, onChange }: { max: number; value: string; onChange: (value: string) => void }) {
  return (
    <Field label="Rating">
      <select required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose a rating</option>
        {Array.from({ length: max }, (_, i) => max - i).map((n) => <option key={n} value={n}>{n} out of {max}</option>)}
      </select>
    </Field>
  )
}

function ReviewCard({ review: r, max }: { review: VehicleReview; max: number }) {
  return (
    <li className="review-card">
      <header>
        <Picture src={r.avatarUrl} alt="" fallback={r.author[0]} className="avatar" />
        <div>
          <h3>{r.author}</h3>
          <time dateTime={r.createdAt}>{formatDate(r.createdAt)}</time>
        </div>
        <span className="rating"><Star aria-hidden="true" /> <strong>{r.rating}</strong><span className="sr-only"> out of {max}</span></span>
      </header>
      <span className={`status ${r.boughtOrRented ? 'status-approved' : 'status-neutral'}`}>
        {r.boughtOrRented ? 'Bought or rented this car' : 'Has not bought or rented this car'}
      </span>
      <p>{r.text}</p>
    </li>
  )
}

function ReviewForm({ vehicleId, mine, max, onSaved }: { vehicleId: string; mine?: VehicleReview; max: number; onSaved: () => void }) {
  const [rating, setRating] = useState(mine ? String(mine.rating) : '')
  const [text, setText] = useState(mine?.text ?? '')
  const [boughtOrRented, setBoughtOrRented] = useState(mine?.boughtOrRented)
  const name = useId()
  return (
    <Form
      submitLabel={mine ? 'Save review' : 'Post review'}
      onSubmit={async () => {
        await api.saveVehicleReview(vehicleId, { rating: Number(rating), text: text.trim(), boughtOrRented: !!boughtOrRented })
        onSaved()
      }}
    >
      <fieldset className="offer-options">
        <legend>Your experience with this car</legend>
        {([[true, 'I bought or rented this car'], [false, 'I have not bought or rented this car']] as const).map(([value, label]) => (
          <label key={label}>
            <input type="radio" name={name} required checked={boughtOrRented === value} onChange={() => setBoughtOrRented(value)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <RatingField max={max} value={rating} onChange={setRating} />
      <Field label="Your review">
        <textarea required rows={4} maxLength={1000} value={text} onChange={(e) => { e.target.setCustomValidity(e.target.value.trim() ? '' : 'Write a few words.'); setText(e.target.value) }} />
      </Field>
      <p className="fine-print">Your name, profile picture and the choice above are shown with your review.</p>
    </Form>
  )
}

function Loaded({ vehicleId, name, data, reload }: { vehicleId: string; name: string; data: VehicleReviews; reload: () => void }) {
  const { user, withSignIn } = useSession()
  const [open, setOpen] = useState<'all' | 'write' | null>(null)
  const { reviews, average, ratingMax } = data
  const mine = user ? reviews.find((r) => r.authorId === user.id) : undefined
  const preview = reviews.slice(0, PREVIEW_COUNT)
  const hasMore = reviews.length > PREVIEW_COUNT || preview.some((r) => r.text.length > PREVIEW_LENGTH)
  return (
    <>
      <header className="section-head">
        <div>
          <h2>Reviews</h2>
          <p className="subtitle">{average == null ? 'No reviews yet' : `${average} out of ${ratingMax}, ${plural(reviews.length, 'review')}`}</p>
        </div>
        {(!user || user.role === 'customer') && (
          <button className="btn" onClick={() => withSignIn((u) => { if (u.role === 'customer') setOpen('write') }, 'Sign in to review this car.')}>
            {mine ? 'Edit your review' : 'Write a review'}
          </button>
        )}
      </header>
      {reviews.length
        ? <ul className="review-grid">{preview.map((r) => <ReviewCard key={r.id} review={r} max={ratingMax} />)}</ul>
        : <p>Be the first to share what you think of the {name}.</p>}
      {hasMore && <button className="btn" onClick={() => setOpen('all')}>See all {plural(reviews.length, 'review')}</button>}
      {open === 'all' && (
        <Dialog title={`${name} reviews`} onClose={() => setOpen(null)}>
          <ul className="review-all">{reviews.map((r) => <ReviewCard key={r.id} review={r} max={ratingMax} />)}</ul>
        </Dialog>
      )}
      {open === 'write' && (
        <Dialog title={mine ? 'Edit your review' : `Review the ${name}`} onClose={() => setOpen(null)}>
          <ReviewForm key={mine?.id} vehicleId={vehicleId} mine={mine} max={ratingMax} onSaved={() => { setOpen(null); reload() }} />
        </Dialog>
      )}
    </>
  )
}

export function VehicleReviewSection({ vehicleId, name }: { vehicleId: string; name: string }) {
  const state = useAsync(() => api.vehicleReviews(vehicleId), [vehicleId])
  return (
    <section className="reviews">
      <Async state={state}>{(data) => <Loaded vehicleId={vehicleId} name={name} data={data} reload={state.reload} />}</Async>
    </section>
  )
}
