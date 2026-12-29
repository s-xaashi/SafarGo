import { useState } from 'react'
import type { Offer, OfferWithVehicle } from '../api'
import { Dialog } from './ui'

/** The seller's own photo, or the model's picture when they added none. */
export const listingImage = (o: OfferWithVehicle) => o.images[0] ?? o.vehicle.images[0]

/** What the seller says and shows about the actual car, if anything. */
export function ListingDetails({ offer: o, sellerName }: { offer: Offer; sellerName: string }) {
  const [open, setOpen] = useState(false)
  if (!o.images.length && !o.description) return null
  return (
    <div className="listing-details">
      {o.description && <p>{o.description}</p>}
      {o.images.length > 0 && (
        <button type="button" className="listing-photos" onClick={() => setOpen(true)} aria-label={`See ${sellerName}'s photos (${o.images.length})`}>
          {o.images.slice(0, 4).map((src, i) => <img key={i} src={src} alt="" />)}
          {o.images.length > 4 && <span>+{o.images.length - 4}</span>}
        </button>
      )}
      {open && (
        <Dialog title={`Photos from ${sellerName}`} onClose={() => setOpen(false)}>
          <ul className="photo-list">{o.images.map((src, i) => <li key={i}><img src={src} alt={`Photo ${i + 1} from ${sellerName}`} /></li>)}</ul>
        </Dialog>
      )}
    </div>
  )
}
