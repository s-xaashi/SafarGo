import type { BodyType, Condition, DealMode, Role, VehicleSummary } from '../api'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: import.meta.env.VITE_CURRENCY || 'USD', maximumFractionDigits: 0,
})
const number = new Intl.NumberFormat('en-US')

export const formatPrice = (value: number) => money.format(value)
export const formatNumber = (value: number) => number.format(value)
export const formatKm = (value: number) => `${number.format(value)} km`

export const bodyLabel: Record<BodyType, string> = {
  sedan: 'Sedan', hatchback: 'Hatchback', coupe: 'Coupe', suv: 'SUV', pickup: 'Pickup', van: 'Van',
}
export const conditionLabel: Record<Condition, string> = { new: 'New', used: 'Used' }
export const modeLabel: Record<DealMode, string> = { buy: 'Buy', rent: 'Rent' }
export const roleLabel: Record<Role, string> = {
  customer: 'Customer', brand: 'Brand', dealership: 'Dealership', agency: 'Rental agency', admin: 'Admin',
}

export function availabilityLabel(v: Pick<VehicleSummary, 'buyFrom' | 'rentFrom'>) {
  if (v.buyFrom != null && v.rentFrom != null) return 'Buy or rent'
  if (v.buyFrom != null) return 'For sale'
  if (v.rentFrom != null) return 'For rent'
  return 'Unavailable'
}

export const vehicleName = (v: Pick<VehicleSummary, 'brand' | 'model'>) => `${v.brand.name} ${v.model}`
export const plural = (n: number, one: string, many = `${one}s`) => `${number.format(n)} ${n === 1 ? one : many}`
