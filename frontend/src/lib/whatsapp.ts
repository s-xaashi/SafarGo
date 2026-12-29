import type { OfferWithSeller, VehicleSummary } from '../api'
import { formatDate, returnDate } from './dates'
import { formatKm, formatPrice, vehicleName } from './format'

/** wa.me expects the international number as digits only. */
export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`
}

export function enquiryMessage(
  vehicle: VehicleSummary,
  offer: OfferWithSeller,
  url: string,
  rental?: { startDate: string; days: number },
) {
  const name = `${vehicleName(vehicle)} ${vehicle.year}`
  const request =
    offer.mode === 'rent' && rental
      ? `I would like to rent the ${name} from ${formatDate(rental.startDate)} to ${formatDate(returnDate(rental.startDate, rental.days))} (${rental.days} ${rental.days === 1 ? 'day' : 'days'}, listed at ${formatPrice(offer.price)} per day).`
      : `I would like to buy the ${name} (${offer.condition}${offer.condition === 'used' ? `, ${formatKm(offer.mileageKm)}` : ''}, listed at ${formatPrice(offer.price)}).`
  return `Hello ${offer.seller.name}, I found you on SafarGo. ${request} Is it available?\n${url}`
}
