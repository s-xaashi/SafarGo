import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, type OfferWithSeller, type VehicleDetail } from '../api'
import { DealDialog } from '../components/DealDialog'
import { FavoriteButton } from '../components/FavoriteButton'
import { ListingDetails } from '../components/listings'
import { VehicleReviewSection } from '../components/reviews'
import { MapLink, place, Rating } from '../components/sellers'
import { Async, Message, Picture, useTitle } from '../components/ui'
import { Carousel } from '../components/vehicles'
import { availabilityLabel, bodyLabel, conditionLabel, formatKm, formatNumber, formatPrice, plural, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { useSession } from '../state/session'

function Gallery({ vehicle }: { vehicle: VehicleDetail }) {
  const [index, setIndex] = useState(0)
  const name = vehicleName(vehicle)
  return (
    <div className="gallery">
      <div className="gallery-main">
        <span className="watermark" aria-hidden="true" data-text={vehicle.brand.name} />
        <Picture src={vehicle.images[index]} alt={`${name}, photo ${index + 1}`} fallback="No photo yet" />
      </div>
      {vehicle.images.length > 1 && (
        <ul>
          {vehicle.images.map((src, i) => (
            <li key={i}><button aria-label={`Show photo ${i + 1}`} aria-pressed={i === index} onClick={() => setIndex(i)}><img src={src} alt="" /></button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

function OfferList({ title, offers, onChat }: { title: string; offers: OfferWithSeller[]; onChat?: (o: OfferWithSeller) => void }) {
  if (!offers.length) return null
  return (
    <section>
      <h2>{title}</h2>
      <ul className="offer-list">
        {offers.map((o) => (
          <li key={o.id}>
            <div className="offer-seller">
              <h3><Link to={`/sellers/${o.sellerId}`}>{o.seller.name}</Link></h3>
              <p>{place(o.seller)}</p>
              <p className="offer-links"><Rating seller={o.seller} /><MapLink seller={o.seller} /></p>
              <ListingDetails offer={o} sellerName={o.seller.name} />
            </div>
            <p className="offer-meta">{conditionLabel[o.condition]}{o.condition === 'used' && `, ${formatKm(o.mileageKm)}`}<br />{o.quantity} available</p>
            <p className="offer-price"><strong>{formatPrice(o.price)}</strong>{o.mode === 'rent' && '/day'}</p>
            {onChat && <button className="btn" aria-label={`Contact ${o.seller.name} about this vehicle`} onClick={() => onChat(o)}>Contact</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Detail({ vehicle: v }: { vehicle: VehicleDetail }) {
  const { user, withSignIn } = useSession()
  const [deal, setDeal] = useState<{ offer?: OfferWithSeller } | null>(null)
  useTitle(vehicleName(v))
  const mayEnquire = !user || user.role === 'customer'
  const open = (offer?: OfferWithSeller) =>
    withSignIn((signedIn) => { if (signedIn.role === 'customer') setDeal({ offer }) }, 'Sign in to buy or rent. You can keep browsing without an account.')

  const used = v.offers.filter((o) => o.condition === 'used').map((o) => o.mileageKm)
  const mileage = used.length ? (Math.min(...used) === Math.max(...used) ? formatKm(used[0]) : `${formatNumber(Math.min(...used))} to ${formatKm(Math.max(...used))}`) : undefined
  const specs: [string, string | undefined][] = [
    ['Year', String(v.year)], ['Condition', v.conditions.map((c) => conditionLabel[c]).join(', ')],
    ['Mileage (used)', mileage], ['Transmission', v.transmission], ['Fuel', v.fuel], ['Engine', v.engine],
    ['Horsepower', v.horsepower ? `${formatNumber(v.horsepower)} hp` : undefined], ['Type', bodyLabel[v.body]],
  ]

  return (
    <>
      <div className="vehicle-top">
        <Gallery vehicle={v} />
        <section className="vehicle-info">
          <header>
            <Picture src={v.brand.logoUrl} alt="" fallback={v.brand.name[0]} className="brand-mark" />
            <div><h1>{v.model}</h1><p><Link to={`/brands/${v.brandId}`}>{v.brand.name}</Link></p></div>
            <FavoriteButton kind="vehicle" id={v.id} name={vehicleName(v)} />
          </header>
          <dl className="price-block">
            {v.buyFrom != null && <div><dt>Buy from</dt><dd>{formatPrice(v.buyFrom)}</dd></div>}
            {v.rentFrom != null && <div><dt>Rent from</dt><dd>{formatPrice(v.rentFrom)}<small>/day</small></dd></div>}
          </dl>
          {v.offers.length ? (
            <>
              <p>{availabilityLabel(v)}, {plural(v.quantity, 'vehicle')} available</p>
              <button className="btn btn-primary btn-wide" disabled={!mayEnquire} onClick={() => open()}>
                {v.buyFrom != null && v.rentFrom != null ? 'Buy or rent' : v.buyFrom != null ? 'Buy' : 'Rent'}
              </button>
              {!mayEnquire && <p className="fine-print">Only customer accounts can contact sellers.</p>}
            </>
          ) : <Message title="Currently unavailable">No dealership or rental agency has this vehicle right now.</Message>}
          <dl className="specs">
            {specs.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      </div>
      <OfferList title="Dealerships near you" offers={v.offers.filter((o) => o.mode === 'buy')} onChat={mayEnquire ? open : undefined} />
      <OfferList title="Rental agencies near you" offers={v.offers.filter((o) => o.mode === 'rent')} onChat={mayEnquire ? open : undefined} />
      {v.background && <section className="prose"><h2>About the {v.model}</h2><p>{v.background}</p></section>}
      <VehicleReviewSection vehicleId={v.id} name={vehicleName(v)} />
      <Carousel title="Similar models" subtitle={`More from ${v.brand.name}`} vehicles={v.similarModels} />
      <Carousel title="You might also like" subtitle="From other brands" vehicles={v.otherBrands} />
      {deal && <DealDialog vehicle={v} initial={deal.offer} onClose={() => setDeal(null)} />}
    </>
  )
}

function VehicleLoader({ id }: { id: string }) {
  const state = useAsync(() => api.vehicle(id), [id])
  return <Async state={state}>{(vehicle) => <Detail vehicle={vehicle} />}</Async>
}

/** Keyed so that a slow connection never leaves the previous car on screen. */
export function VehiclePage() {
  const { id = '' } = useParams()
  return <VehicleLoader key={id} id={id} />
}
