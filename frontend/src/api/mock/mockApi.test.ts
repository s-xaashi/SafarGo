import { describe, expect, it } from 'vitest'
import { addDays, today } from '../../lib/dates'
import type { Api, NewVehicleInput, OfferInput, RegisterInput, SubmissionChange } from '../types'
import { createMockApi } from './mockApi'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size }, clear: () => map.clear(), key: () => null,
    getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v) }, removeItem: (k) => { map.delete(k) },
  }
}
const as = async (name: string): Promise<Api> => {
  const api = createMockApi(memoryStorage())
  await api.signIn(`${name}@example.com`, '')
  return api
}
const listing = { vehicleId: 'swift', mode: 'buy', condition: 'used', price: 5000, mileageKm: 10, quantity: 1, available: true, images: [] as string[], description: '' } satisfies OfferInput

describe('guests', () => {
  it('can browse but not enquire or save', async () => {
    const api = createMockApi(memoryStorage())
    expect((await api.home()).newest.length).toBeGreaterThan(0)
    await expect(api.createEnquiry({ offerId: 'offer-1' })).rejects.toMatchObject({ code: 'unauthenticated' })
    await expect(api.setFavorite('vehicle', 'swift', true)).rejects.toMatchObject({ code: 'unauthenticated' })
  })
})

describe('homepage and brand sorting', () => {
  it('orders new additions by date and popular vehicles by views', async () => {
    const { newest, popular } = await createMockApi(memoryStorage()).home()
    expect(newest.map((v) => v.addedAt)).toEqual(newest.map((v) => v.addedAt).sort().reverse())
    expect(popular.map((v) => v.views)).toEqual(popular.map((v) => v.views).sort((a, b) => b - a))
  })
})

describe('ascending and favorites sorting', () => {
  it('sorts a brand by lowest price, then search results by price or daily rate', async () => {
    const api = createMockApi(memoryStorage())
    const ascending = (n: (number | undefined)[]) => expect(n).toEqual([...n].sort((a, b) => a! - b!))
    ascending((await api.brand('toyota', 'price')).vehicles.map((v) => v.buyFrom))
    ascending((await api.searchVehicles('', { availability: 'buy', sort: 'price' })).map((v) => v.buyFrom))
    ascending((await api.searchVehicles('', { availability: 'rent', sort: 'price' })).map((v) => v.rentFrom))
    expect((await api.searchVehicles('', { sort: 'price' })).at(-1)?.buyFrom).toBeUndefined()
  })
  it('puts the cars most customers saved first and follows new saves', async () => {
    const api = await as('customer')
    const first = async () => (await api.brand('toyota', 'favorites')).vehicles.slice(0, 2).map((v) => v.id)
    expect(await first()).toEqual(['hilux', 'corolla'])
    await api.setFavorite('vehicle', 'corolla', true)
    expect(await first()).toEqual(['corolla', 'hilux'])
  })
  it('saves companies as well as cars', async () => {
    const api = await as('customer')
    await api.setFavorite('seller', 'summit-4x4', true)
    await api.setFavorite('brand', 'suzuki', false)
    const { sellers, brands } = await api.favorites()
    expect(sellers.map((s) => s.id)).toEqual(['summit-4x4', 'coastline-rentals'])
    expect(brands).toEqual([])
    await expect(api.setFavorite('brand', 'nope', true)).rejects.toMatchObject({ code: 'not_found' })
  })
})

describe('search', () => {
  const api = createMockApi(memoryStorage())
  it('matches every word and nothing unrelated', async () => {
    expect((await api.searchVehicles('toyota suv', {})).map((v) => v.id).sort()).toEqual(['land-cruiser', 'rav4'])
    expect(await api.searchVehicles('bicycle', {})).toEqual([])
  })
  it('applies price to sales, or to the daily rate when renting', async () => {
    expect((await api.searchVehicles('', { maxPrice: 10000 })).map((v) => v.id)).toEqual(['swift'])
    const rentals = await api.searchVehicles('', { availability: 'rent', maxPrice: 40 })
    expect(rentals.map((v) => v.id).sort()).toEqual(['golf', 'swift'])
  })
  it('combines availability and location', async () => {
    const both = await api.searchVehicles('', { availability: 'both' })
    expect(both.every((v) => v.buyFrom != null && v.rentFrom != null)).toBe(true)
    const names = await api.searchSellers('', 'Harbour')
    expect(names.map((s) => s.id)).toEqual(['harbour-motors', 'coastline-rentals'])
  })
})

describe('enquiries', () => {
  it('records a rental with its return date and rejects past dates', async () => {
    const api = await as('customer')
    const rental = (await api.vehicle('swift')).offers.find((o) => o.mode === 'rent')!
    await api.createEnquiry({ offerId: rental.id, startDate: today(), days: 2 })
    expect((await api.enquiries())[0]).toMatchObject({ returnDate: addDays(today(), 2), datesPassed: false })
    await expect(api.createEnquiry({ offerId: rental.id, startDate: addDays(today(), -1), days: 2 })).rejects.toMatchObject({ code: 'invalid' })
  })
  it('keeps rentals whose dates have passed', async () => {
    expect((await (await as('customer')).enquiries()).some((e) => e.datesPassed)).toBe(true)
  })
})

describe('business submissions', () => {
  it('go live only after an admin approves them', async () => {
    const api = await as('dealer')
    await api.submit({ kind: 'offer', data: listing })
    expect((await api.vehicle('swift')).offers.some((o) => o.price === 5000)).toBe(false)
    await api.signIn('admin@example.com', '')
    const [pending] = await api.adminSubmissions()
    await api.adminDecide(pending.id, true)
    expect((await api.vehicle('swift')).offers.some((o) => o.price === 5000)).toBe(true)
    await expect(api.adminDecide(pending.id, false)).rejects.toMatchObject({ code: 'invalid' })
  })
  it('do nothing when rejected', async () => {
    const api = await as('dealer')
    await api.submit({ kind: 'offer', data: listing })
    await api.signIn('admin@example.com', '')
    await api.adminDecide((await api.adminSubmissions())[0].id, false)
    expect((await api.vehicle('swift')).offers.some((o) => o.price === 5000)).toBe(false)
  })
  it("cannot touch another business's records", async () => {
    const api = await as('dealer')
    const other = (await api.vehicle('hilux')).offers[0]
    await expect(api.submit({ kind: 'offer', targetId: other.id, data: { ...listing, vehicleId: 'hilux' } })).rejects.toMatchObject({ code: 'forbidden' })
    await expect(api.submit({ kind: 'offer', data: { ...listing, mode: 'rent' } })).rejects.toMatchObject({ code: 'forbidden' })
  })
})

describe('sellers listing their own cars', () => {
  const specs = { brandId: '', brandName: 'Kia', model: 'Sportage', year: 2022, body: 'suv', transmission: 'Automatic', fuel: 'Petrol', engine: '2.0 L', horsepower: 150, background: '', images: ['data:a'] } satisfies NewVehicleInput
  const newCar: SubmissionChange = { kind: 'offer', data: { ...listing, vehicleId: '', images: ['data:a'], description: 'Red' }, newVehicle: specs }
  const approveAll = async (api: Api) => {
    await api.signIn('admin@example.com', '')
    for (const s of (await api.adminSubmissions()).filter((x) => x.status === 'pending')) await api.adminDecide(s.id, true)
  }
  it('show their photos and description once approved', async () => {
    const api = await as('dealer')
    await api.submit({ kind: 'offer', data: { ...listing, images: ['data:a'], description: 'One owner' } })
    await approveAll(api)
    expect((await api.vehicle('swift')).offers.find((o) => o.price === 5000)).toMatchObject({ images: ['data:a'], description: 'One owner' })
  })
  it('can add a car and brand that are missing, without duplicates', async () => {
    const api = await as('dealer')
    await api.submit(newCar)
    await api.submit(newCar)
    expect(await api.searchBrands('kia')).toEqual([])
    await approveAll(api)
    expect(await api.searchBrands('kia')).toHaveLength(1)
    const found = await api.searchVehicles('kia sportage', {})
    expect(found).toHaveLength(1)
    expect((await api.vehicle(found[0].id)).offers).toHaveLength(2)
    await api.signIn('dealer@example.com', '')
    await expect(api.submit(newCar)).rejects.toMatchObject({ code: 'invalid' })
  })
})

describe('signing up', () => {
  const person = { name: 'Ada', email: 'ada@example.com', phone: '1', password: 'x' }
  const dealer: RegisterInput = { ...person, role: 'dealership', business: { name: 'Ada Cars', about: '', address: '1 Road', area: 'Westside', phone: '1', whatsapp: '+1 202 555 0199' } }
  const decide = async (api: Api, approve: boolean) => {
    await api.signIn('admin@example.com', '')
    await api.adminDecide((await api.adminSubmissions()).find((s) => s.change.kind === 'registration' && s.status === 'pending')!.id, approve)
    await api.signIn(person.email, '')
  }
  it('lets customers start at once and never creates admins', async () => {
    const api = createMockApi(memoryStorage())
    expect((await api.register({ ...person, role: 'customer' })).role).toBe('customer')
    await expect(api.register({ ...person, email: 'b@example.com', role: 'admin' as never })).rejects.toMatchObject({ code: 'forbidden' })
  })
  it('hides a business until it is approved, and lets it try again', async () => {
    const api = createMockApi(memoryStorage())
    await api.register(dealer)
    expect((await api.business()).approval).toBe('pending')
    expect(await api.searchSellers('Ada Cars')).toEqual([])
    await expect(api.submit({ kind: 'offer', data: listing })).rejects.toMatchObject({ code: 'forbidden' })
    await expect(api.submit({ kind: 'registration', data: dealer.business! })).rejects.toMatchObject({ code: 'invalid' })
    await decide(api, false)
    expect((await api.business()).approval).toBe('rejected')
    await api.submit({ kind: 'registration', data: dealer.business! })
    await decide(api, true)
    expect((await api.business()).approval).toBe('approved')
    expect(await api.searchSellers('', 'Westside')).toHaveLength(1)
    await api.submit({ kind: 'offer', data: listing })
  })
  it('gives a brand its existing page only if nobody manages it', async () => {
    const nissan = createMockApi(memoryStorage())
    await nissan.register({ ...person, role: 'brand', business: { name: 'nissan', about: '' } })
    await decide(nissan, true)
    expect((await nissan.business()).profile).toMatchObject({ id: 'nissan', name: 'Nissan' })
    expect(await nissan.searchBrands('nissan')).toHaveLength(1)
    const toyota = createMockApi(memoryStorage())
    await toyota.register({ ...person, role: 'brand', business: { name: 'Toyota', about: '' } })
    await expect(decide(toyota, true)).rejects.toMatchObject({ code: 'invalid' })
  })
})

describe('admin', () => {
  it('is closed to everyone else', async () => {
    await expect((await as('customer')).adminUsers()).rejects.toMatchObject({ code: 'forbidden' })
    await expect((await as('dealer')).adminLog()).rejects.toMatchObject({ code: 'forbidden' })
  })
  it('bans without deleting, blocks sign-in and logs the action', async () => {
    const api = await as('admin')
    await api.adminSetBanned('u-customer', true)
    expect((await api.adminUsers()).find((u) => u.id === 'u-customer')?.banned).toBe(true)
    expect((await api.adminLog())[0].action).toContain('Banned')
    await expect(api.signIn('customer@example.com', '')).rejects.toMatchObject({ code: 'forbidden' })
  })
})

describe('car reviews', () => {
  it('are open to customers either way, once per car, and follow the profile', async () => {
    const api = await as('customer')
    await api.saveVehicleReview('golf', { rating: 2, text: ' First ', boughtOrRented: false })
    await api.saveVehicleReview('golf', { rating: 4, text: 'Changed', boughtOrRented: true })
    await api.updateProfile({ name: 'New Name', phone: '', address: '', avatarUrl: 'data:x' })
    const { reviews, average } = await api.vehicleReviews('golf')
    expect(reviews).toHaveLength(1)
    expect(reviews[0]).toMatchObject({ author: 'New Name', avatarUrl: 'data:x', text: 'Changed', boughtOrRented: true })
    expect(average).toBe(4)
  })
  it('are refused for guests, businesses and empty text', async () => {
    const input = { rating: 5, text: 'x', boughtOrRented: true }
    await expect(createMockApi(memoryStorage()).saveVehicleReview('golf', input)).rejects.toMatchObject({ code: 'unauthenticated' })
    await expect((await as('dealer')).saveVehicleReview('golf', input)).rejects.toMatchObject({ code: 'forbidden' })
    await expect((await as('customer')).saveVehicleReview('golf', { ...input, text: ' ' })).rejects.toMatchObject({ code: 'invalid' })
  })
})

describe('reviews', () => {
  it('need eligibility, and it is used up once', async () => {
    const api = await as('customer')
    await expect(api.addReview('harbour-motors', 5, 'x')).rejects.toMatchObject({ code: 'forbidden' })
    await api.addReview('coastline-rentals', 3, 'x')
    expect(await api.seller('coastline-rentals')).toMatchObject({ canReview: false, reviewCount: 3, rating: 4 })
  })
})
