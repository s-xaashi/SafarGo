import { expect, it } from 'vitest'
import type { OfferWithSeller, VehicleSummary } from '../api'
import { returnDate } from './dates'
import { enquiryMessage, whatsappLink } from './whatsapp'

it('counts return dates across months and leap days', () => {
  expect(returnDate('2028-02-28', 1)).toBe('2028-02-29')
  expect(returnDate('2026-12-30', 3)).toBe('2027-01-02')
})

it('builds a WhatsApp link with digits only and an encoded message', () => {
  expect(whatsappLink('+1 202 555 0110', 'Hi & bye')).toBe('https://wa.me/12025550110?text=Hi%20%26%20bye')
})

it('describes the rental in the message', () => {
  const vehicle = { brand: { name: 'Suzuki' }, model: 'Swift', year: 2021 } as VehicleSummary
  const offer = { mode: 'rent', price: 29, seller: { name: 'Agency' } } as OfferWithSeller
  const text = enquiryMessage(vehicle, offer, 'https://x.test', { startDate: '2027-03-01', days: 3 })
  expect(text).toContain('rent the Suzuki Swift 2021 from 1 Mar 2027 to 4 Mar 2027 (3 days, listed at $29 per day)')
})
