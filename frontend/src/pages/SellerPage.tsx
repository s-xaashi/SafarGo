import { MessageCircle, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, type SellerDetail } from '../api'
import { FavoriteButton } from '../components/FavoriteButton'
import { ListingDetails, listingImage } from '../components/listings'
import { RatingField } from '../components/reviews'
import { MapLink, place, Rating } from '../components/sellers'
import { Async, Field, Form, Message, Picture, useTitle } from '../components/ui'
import { formatDate } from '../lib/dates'
import { conditionLabel, formatKm, formatPrice, roleLabel, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { whatsappLink } from '../lib/whatsapp'
import { useSession } from '../state/session'

function ReviewForm({ seller, onAdded }: { seller: SellerDetail; onAdded: () => void }) {
  const [rating, setRating] = useState('')
  const [text, setText] = useState('')
  return (
    <Form submitLabel="Post review" onSubmit={async () => { await api.addReview(seller.id, Number(rating), text.trim()); onAdded() }}>
      <h3>Review {seller.name}</h3>
      <RatingField max={seller.ratingMax} value={rating} onChange={setRating} />
      <Field label="Your review"><textarea required rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} /></Field>
    </Form>
  )
}

function SellerLoader({ id }: { id: string }) {
  const { user } = useSession()
  const state = useAsync(() => api.seller(id), [id, user?.id])
  useTitle(state.data?.name)
  return (
    <Async state={state}>
      {(s) => (
        <>
          <header className="seller-head">
            <Picture src={s.logoUrl} alt="" fallback={s.name[0]} className="avatar" />
            <div>
              <header className="title-row"><h1>{s.name}</h1><FavoriteButton kind="seller" id={s.id} name={s.name} /></header>
              <p className="subtitle">{roleLabel[s.kind]}</p>
              <p>{s.about}</p>
              <p className="offer-links"><Rating seller={s} /> {s.address && <><span>{place(s)}</span><MapLink seller={s} /></>}</p>
            </div>
            <div className="seller-contact">
              {s.whatsapp && (
                <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(s.whatsapp, `Hello ${s.name}, I found you on SafarGo and have a question.`)}>
                  <MessageCircle /> Chat on WhatsApp
                </a>
              )}
              {s.phone && <a className="btn" href={`tel:${s.phone.replace(/\s/g, '')}`}><Phone /> {s.phone}</a>}
            </div>
          </header>
          <section>
            <h2>{s.kind === 'agency' ? 'Vehicles to rent' : 'Vehicles for sale'}</h2>
            {!s.offers.length && <Message title="Nothing listed right now" />}
            <ul className="model-list">
              {s.offers.map((o) => (
                <li key={o.id}>
                  <Picture src={listingImage(o)} alt="" fallback="No photo yet" />
                  <div>
                    <h3><Link to={`/vehicles/${o.vehicleId}`}>{vehicleName(o.vehicle)}</Link></h3>
                    <p>{[o.vehicle.year, conditionLabel[o.condition], o.condition === 'used' && formatKm(o.mileageKm)].filter(Boolean).join(' · ')}</p>
                    <p>{o.quantity} available</p>
                    <ListingDetails offer={o} sellerName={s.name} />
                  </div>
                  <p className="prices"><span><strong>{formatPrice(o.price)}</strong>{o.mode === 'rent' && '/day'}</span></p>
                </li>
              ))}
            </ul>
          </section>
          <section className="prose">
            <h2>Reviews</h2>
            {s.canReview && <ReviewForm seller={s} onAdded={state.reload} />}
            {!s.reviews.length && <p>No reviews yet.</p>}
            <ul className="review-list">
              {s.reviews.map((r) => (
                <li key={r.id}><p><strong>{r.author}</strong> <span>{r.rating} out of {s.ratingMax}, {formatDate(r.createdAt)}</span></p><p>{r.text}</p></li>
              ))}
            </ul>
          </section>
        </>
      )}
    </Async>
  )
}

export function SellerPage() {
  const { id = '' } = useParams()
  return <SellerLoader key={id} id={id} />
}
