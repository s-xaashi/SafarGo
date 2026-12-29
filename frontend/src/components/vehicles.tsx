import { ChevronLeft, ChevronRight, Gauge } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { VehicleSummary } from '../api'
import { availabilityLabel, conditionLabel, formatNumber, formatPrice, vehicleName } from '../lib/format'
import { FavoriteButton } from './FavoriteButton'
import { Picture } from './ui'

export function Prices({ vehicle: v }: { vehicle: VehicleSummary }) {
  if (v.buyFrom == null && v.rentFrom == null) return <p className="prices">No current offers</p>
  return (
    <p className="prices">
      {v.buyFrom != null && <span><strong>{formatPrice(v.buyFrom)}</strong></span>}
      {v.rentFrom != null && <span><strong>{formatPrice(v.rentFrom)}</strong>/day</span>}
    </p>
  )
}

/** `large` is the tinted version with the brand name set behind the car. */
export function VehicleCard({ vehicle: v, variant = 'plain' }: { vehicle: VehicleSummary; variant?: 'plain' | 'large' }) {
  const condition = v.conditions.length === 2 ? 'New, used' : v.conditions.map((c) => conditionLabel[c]).join('')
  return (
    <article className={`vehicle-card ${variant}`}>
      <header>
        <Picture src={v.brand.logoUrl} alt="" fallback={v.brand.name[0]} className="brand-mark" />
        <div>
          <h3><Link to={`/vehicles/${v.id}`}>{v.model}</Link></h3>
          <p><Link to={`/brands/${v.brandId}`}>{v.brand.name}</Link>, {v.year}</p>
        </div>
        <FavoriteButton kind="vehicle" id={v.id} name={vehicleName(v)} />
      </header>
      <div className="vehicle-image">
        {variant === 'large' && <span className="watermark" aria-hidden="true" data-text={v.brand.name} />}
        <Picture src={v.images[0]} alt={vehicleName(v)} fallback="No photo yet" />
      </div>
      <ul className="facts">
        <li className="tag">{availabilityLabel(v)}</li>
        {condition && <li>{condition}</li>}
        <li><Gauge aria-hidden="true" /> {formatNumber(v.horsepower)} hp</li>
      </ul>
      <Prices vehicle={v} />
    </article>
  )
}

export function VehicleGrid({ vehicles }: { vehicles: VehicleSummary[] }) {
  return <ul className="vehicle-grid">{vehicles.map((v) => <li key={v.id}><VehicleCard vehicle={v} /></li>)}</ul>
}

export function Carousel({ title, subtitle, vehicles, variant, action }: {
  title: ReactNode; subtitle?: string; vehicles: VehicleSummary[]; variant?: 'plain' | 'large'; action?: ReactNode
}) {
  const track = useRef<HTMLUListElement>(null)
  if (!vehicles.length) return null
  const scroll = (direction: number) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.85 })
  return (
    <section className="carousel">
      <header className="section-head">
        <div><h2>{title}</h2>{subtitle && <p className="subtitle">{subtitle}</p>}</div>
        <div className="section-actions">
          {action}
          <button className="icon-btn" onClick={() => scroll(-1)} aria-label="Scroll back"><ChevronLeft /></button>
          <button className="icon-btn" onClick={() => scroll(1)} aria-label="Scroll forward"><ChevronRight /></button>
        </div>
      </header>
      <ul ref={track} className={`carousel-track ${variant ?? 'plain'}`} tabIndex={0} aria-label="Vehicles">
        {vehicles.map((v) => <li key={v.id}><VehicleCard vehicle={v} variant={variant} /></li>)}
      </ul>
    </section>
  )
}
