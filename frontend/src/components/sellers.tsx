import { MapPin, Star } from 'lucide-react'
import { Link } from 'react-router'
import type { Brand, Seller } from '../api'
import { plural, roleLabel } from '../lib/format'
import { FavoriteButton } from './FavoriteButton'
import { Picture } from './ui'

const mapUrl = (s: Seller) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}`)}`

export function MapLink({ seller }: { seller: Seller }) {
  return <a className="map-link" href={mapUrl(seller)} target="_blank" rel="noreferrer" ><MapPin /> View on map<span className="sr-only">: {seller.name}</span></a>
}

export function Rating({ seller: s }: { seller: Pick<Seller, 'rating' | 'reviewCount'> }) {
  if (s.rating == null) return <span className="rating">No reviews yet</span>
  return <span className="rating"><Star aria-hidden="true" /> <strong>{s.rating}</strong> ({plural(s.reviewCount, 'review')})</span>
}

export const place = (s: Seller) => (s.distanceKm == null ? s.address : `${s.address}, ${s.distanceKm} km away`)

export function SellerList({ sellers }: { sellers: Seller[] }) {
  return (
    <ul className="seller-list">
      {sellers.map((s) => (
        <li key={s.id}>
          <Picture src={s.logoUrl} alt="" fallback={s.name[0]} className="avatar" />
          <div><h3><Link to={`/sellers/${s.id}`}>{s.name}</Link></h3><p>{roleLabel[s.kind]}</p><p>{place(s)}</p></div>
          <Rating seller={s} />
          <MapLink seller={s} />
          <FavoriteButton kind="seller" id={s.id} name={s.name} />
        </li>
      ))}
    </ul>
  )
}

export function BrandGrid({ brands }: { brands: Brand[] }) {
  return (
    <ul className="brand-grid">
      {brands.map((b) => (
        <li key={b.id}><Link to={`/brands/${b.id}`}><Picture src={b.logoUrl} alt="" fallback={b.name[0]} className="brand-mark" />{b.name}</Link><FavoriteButton kind="brand" id={b.id} name={b.name} /></li>
      ))}
    </ul>
  )
}
