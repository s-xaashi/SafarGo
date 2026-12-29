import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { api, type Condition, type DealMode, type Offer, type VehicleDetail } from '../api'
import { formatDate, returnDate, today } from '../lib/dates'
import { conditionLabel, formatKm, formatPrice, modeLabel, plural, vehicleName } from '../lib/format'
import { enquiryMessage, whatsappLink } from '../lib/whatsapp'
import { ListingDetails } from './listings'
import { Dialog, Field, Segmented } from './ui'

const MAX_DAYS = 365

/**
 * Helps the customer pick an offer, then hands over to WhatsApp. SafarGo takes
 * no payment and makes no booking; buyer and seller settle everything there.
 */
export function DealDialog({ vehicle, initial, onClose }: {
  vehicle: VehicleDetail; initial?: Offer; onClose: () => void
}) {
  const offersFor = (m: DealMode, c?: Condition) => vehicle.offers.filter((o) => o.mode === m && (!c || o.condition === c))
  const [mode, setMode] = useState<DealMode>(initial?.mode ?? (offersFor('buy').length ? 'buy' : 'rent'))
  const [condition, setCondition] = useState<Condition>(
    initial?.mode === 'buy' ? initial.condition : offersFor('buy', 'new').length ? 'new' : 'used',
  )
  const [offerId, setOfferId] = useState(initial?.id)
  const [startDate, setStartDate] = useState(today())
  const [days, setDays] = useState('3')
  const [state, setState] = useState<{ sent?: boolean; error?: string }>({})

  const offers = mode === 'buy' ? offersFor('buy', condition) : offersFor('rent')
  const offer = offers.find((o) => o.id === offerId) ?? offers[0]
  const dayCount = Number(days)
  const daysError = Number.isInteger(dayCount) && dayCount >= 1 && dayCount <= MAX_DAYS ? undefined : `Enter a whole number from 1 to ${MAX_DAYS}.`
  const dateError = !startDate ? 'Choose a start date.' : startDate < today() ? 'Choose today or a later date.' : undefined
  const rental = mode === 'rent' && !daysError && !dateError ? { startDate, days: dayCount } : undefined
  const ready = offer && (mode === 'buy' || rental)
  const message = ready ? enquiryMessage(vehicle, offer, `${location.origin}/vehicles/${vehicle.id}`, rental) : ''

  return (
    <Dialog title={vehicleName(vehicle)} onClose={onClose} className="deal-dialog">
      <Segmented
        label="Buy or rent" value={mode} onChange={setMode}
        options={(['buy', 'rent'] as const).map((id) => ({ id, label: modeLabel[id], disabled: !offersFor(id).length }))}
      />
      {mode === 'buy' && (
        <Segmented
          label="Condition" value={condition} onChange={setCondition}
          options={(['new', 'used'] as const).map((id) => ({ id, label: conditionLabel[id], disabled: !offersFor('buy', id).length }))}
        />
      )}
      {mode === 'rent' && (
        <div className="field-row">
          <Field label="Start date" error={dateError}><input type="date" min={today()} value={startDate} onChange={(e) => setStartDate(e.target.value)} /></Field>
          <Field label="Number of days" error={daysError}><input type="number" min={1} max={MAX_DAYS} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
          <div className="field"><span className="label">Return date</span><output>{rental ? formatDate(returnDate(startDate, dayCount)) : 'Not set'}</output></div>
        </div>
      )}
      <fieldset className="offer-options">
        <legend>{mode === 'buy' ? 'Choose a dealership' : 'Choose a rental agency'}</legend>
        {offers.map((o) => (
          <label key={o.id}>
            <input type="radio" name="offer" checked={o.id === offer?.id} onChange={() => setOfferId(o.id)} />
            <span>
              <strong>{o.seller.name}</strong>
              <small>{[o.seller.area, o.condition === 'used' && formatKm(o.mileageKm), `${o.quantity} available`].filter(Boolean).join(', ')}</small>
            </span>
            <span className="offer-price"><strong>{formatPrice(o.price)}</strong>{mode === 'rent' && '/day'}</span>
          </label>
        ))}
      </fieldset>
      {offer && <ListingDetails offer={offer} sellerName={offer.seller.name} />}
      {rental && offer && (
        <p className="deal-total"><span>{plural(dayCount, 'day')} at the listed price</span><strong>{formatPrice(offer.price * dayCount)}</strong></p>
      )}
      {message && <div className="message-preview"><h3>Your message</h3><p>{message}</p></div>}
      {ready ? (
        <a
          className="btn btn-whatsapp btn-wide" href={whatsappLink(offer.seller.whatsapp, message)} target="_blank" rel="noreferrer"
          onClick={() => {
            // The link opens regardless; this only keeps a record for the customer.
            api.createEnquiry({ offerId: offer.id, ...rental }).then(() => setState({ sent: true }), (e: Error) => setState({ error: e.message }))
          }}
        ><MessageCircle /> Chat on WhatsApp</a>
      ) : <button className="btn btn-whatsapp btn-wide" disabled><MessageCircle /> Chat on WhatsApp</button>}
      {state.sent && <p className="notice notice-ok" role="status">WhatsApp opened in a new tab. This enquiry is saved under My enquiries.</p>}
      {state.error && <p className="notice notice-error" role="alert">WhatsApp opened, but the enquiry was not saved: {state.error}</p>}
      <p className="fine-print">You agree the price, payment and handover directly with the seller. SafarGo does not take payments.</p>
    </Dialog>
  )
}
