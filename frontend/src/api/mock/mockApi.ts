import { returnDate, today } from '../../lib/dates'
import { bodyLabel, conditionLabel, formatKm, formatPrice, roleLabel } from '../../lib/format'
import {
  ApiError, type Api, type Brand, type BusinessInput, type BusinessRole, type Condition, type Enquiry, type FavoriteKind, type Filters, type Offer,
  type NewVehicleInput, type OfferWithSeller, type OfferWithVehicle, type Role, type Submission, type SubmissionChange, type User,
  type Vehicle, type VehicleSummary,
} from '../types'
import { seed, type Customer, type Db, type StoredEnquiry } from './data'

const STORAGE_KEY = 'safargo-sample'
const DB_VERSION = 4
const RATING_MAX = 5

function load(storage?: Storage): Db {
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null') as Db | null
    if (saved?.version === DB_VERSION) return saved
  } catch { /* Unreadable sample data is simply reseeded. */ }
  return seed()
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const newest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)
const remember = (list: string[], item: string, max = 12) => [item, ...list.filter((x) => x !== item)].slice(0, max)

/**
 * In-browser stand-in for the backend. It applies the rules a real one must
 * apply (roles, ownership, approval, visibility) so the interface can be
 * exercised properly, but it is a prototype aid and NOT a security boundary.
 */
export function createMockApi(storage: Storage | undefined = globalThis.localStorage): Api {
  let db = load(storage)

  const save = () => {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(db))
    } catch {
      throw new ApiError('invalid', 'The sample could not save this. Try smaller images.')
    }
  }
  const id = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  const find = <T extends { id: string }>(list: T[], key: string, what: string): T => {
    const item = list.find((x) => x.id === key)
    if (!item) throw new ApiError('not_found', `This ${what} could not be found. It may have been removed.`)
    return item
  }

  // --- Session and permissions -------------------------------------------

  const current = () => db.users.find((u) => u.id === db.sessionUserId && !u.banned) ?? null
  const requireRole = (...roles: Role[]): User => {
    const user = current()
    if (!user) throw new ApiError('unauthenticated', 'Sign in to continue.')
    if (roles.length && !roles.includes(user.role)) throw new ApiError('forbidden', 'Your account does not have access to this.')
    return user
  }
  const customerOf = (user: User): Customer =>
    (db.customers[user.id] ??= { favorites: [], viewedVehicles: [], viewedBrands: [], searches: [] })
  /** Records activity for signed-in customers only. */
  const track = (update: (c: Customer) => void) => {
    const user = current()
    if (user?.role === 'customer') update(customerOf(user))
  }

  // --- Views over the stored records -------------------------------------

  const openOffers = (vehicleId: string) => db.offers.filter((o) => o.vehicleId === vehicleId && o.available && o.quantity > 0)

  const summarise = (v: Vehicle): VehicleSummary => {
    const offers = openOffers(v.id)
    const lowest = (mode: Offer['mode']) => {
      const prices = offers.filter((o) => o.mode === mode).map((o) => o.price)
      return prices.length ? Math.min(...prices) : undefined
    }
    return {
      ...v,
      brand: find(db.brands, v.brandId, 'brand'),
      buyFrom: lowest('buy'),
      rentFrom: lowest('rent'),
      conditions: (['new', 'used'] as Condition[]).filter((c) => offers.some((o) => o.mode === 'buy' && o.condition === c)),
      quantity: offers.reduce((sum, o) => sum + o.quantity, 0),
    }
  }
  const summaries = (ids: string[]) =>
    ids.map((x) => db.vehicles.find((v) => v.id === x)).filter((v) => v != null).map(summarise)
  const latest = () => [...db.vehicles].sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  const popular = () => [...db.vehicles].sort((a, b) => b.views - a.views)

  /** Lowest price first. Vehicles without that kind of price go last. */
  const cheapest = (list: VehicleSummary[], price: 'buyFrom' | 'rentFrom' = 'buyFrom') =>
    [...list].sort((a, b) => (a[price] ?? Number.MAX_VALUE) - (b[price] ?? Number.MAX_VALUE))
  const mostSaved = () => {
    const saves = Object.values(db.customers).flatMap((c) => c.favorites)
    const count = (v: Vehicle) => saves.filter((key) => key === `vehicle:${v.id}`).length
    return latest().sort((a, b) => count(b) - count(a))
  }

  const withSeller = (o: Offer): OfferWithSeller => ({ ...o, seller: find(db.sellers, o.sellerId, 'seller') })
  const withVehicle = (o: Offer): OfferWithVehicle => ({ ...o, vehicle: summarise(find(db.vehicles, o.vehicleId, 'vehicle')) })
  const nearestFirst = (a: { distanceKm?: number }, b: { distanceKm?: number }) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)

  const expandEnquiry = (e: StoredEnquiry): Enquiry => {
    const offer = find(db.offers, e.offerId, 'listing')
    return {
      ...e,
      offer: withSeller(offer),
      vehicle: summarise(find(db.vehicles, offer.vehicleId, 'vehicle')),
      customerName: db.users.find((u) => u.id === e.customerId)?.name ?? 'Deleted user',
      returnDate: e.startDate && e.days ? returnDate(e.startDate, e.days) : undefined,
      datesPassed: !!e.startDate && e.startDate < today(),
    }
  }

  // --- Search ------------------------------------------------------------

  const haystack = (v: Vehicle) =>
    `${db.brands.find((b) => b.id === v.brandId)?.name} ${v.model} ${v.year} ${bodyLabel[v.body]} ${v.fuel}`.toLowerCase()

  /** Every word must match; brand and model matches rank above the rest. */
  const matchVehicles = (query: string) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return popular()
      .filter((v) => words.every((w) => haystack(v).includes(w)))
      .map((v) => ({ v, score: words.filter((w) => `${v.brandId} ${v.model}`.toLowerCase().includes(w)).length }))
      .sort((a, b) => b.score - a.score)
      .map(({ v }) => v)
  }

  const matchesFilters = (v: Vehicle, f: Filters) => {
    if (f.brand && v.brandId !== f.brand) return false
    if (f.model && v.model !== f.model) return false
    if (f.body && v.body !== f.body) return false
    if (f.minHp && v.horsepower < f.minHp) return false
    const offers = openOffers(v.id).filter((o) => !f.location || find(db.sellers, o.sellerId, 'seller').area === f.location)
    // Prices mean "sale price" unless only rentals are wanted, then "per day".
    const priceMode = f.availability === 'rent' ? 'rent' : 'buy'
    const fits = (mode: Offer['mode']) =>
      offers.some((o) =>
        o.mode === mode
        && (!f.condition || mode === 'rent' || o.condition === f.condition)
        && (mode !== priceMode || ((f.minPrice == null || o.price >= f.minPrice) && (f.maxPrice == null || o.price <= f.maxPrice))))
    if (f.availability === 'both') return fits('buy') && fits('rent')
    if (f.availability) return fits(f.availability)
    if (f.condition || f.minPrice != null || f.maxPrice != null) return fits('buy')
    return !f.location || offers.length > 0
  }

  const nearest = (v: Vehicle) => Math.min(...openOffers(v.id).map((o) => find(db.sellers, o.sellerId, 'seller').distanceKm ?? Infinity), Infinity)

  // --- Submissions -------------------------------------------------------

  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const brandNamed = (name: string) => db.brands.find((b) => same(b.name, name))
  /** The catalogue entry a seller's "not on the list" vehicle would duplicate. */
  const existingVehicle = (v: NewVehicleInput) => {
    const brandId = v.brandId || brandNamed(v.brandName ?? '')?.id
    return db.vehicles.find((x) => x.brandId === brandId && same(x.model, v.model) && x.year === v.year)
  }
  const brandLabel = (v: NewVehicleInput) => (v.brandId ? find(db.brands, v.brandId, 'brand').name : v.brandName?.trim() ?? '')

  /** The public record of a business. Missing until its registration is approved. */
  const businessRecord = (role: Role, businessId: string) =>
    role === 'brand' ? db.brands.find((b) => b.id === businessId) : db.sellers.find((s) => s.id === businessId)
  const registrationOf = (businessId: string) =>
    db.submissions.filter((s) => s.businessId === businessId && s.change.kind === 'registration').at(-1)

  const checkBusiness = (role: BusinessRole, data: BusinessInput) => {
    if (!data.name.trim()) throw new ApiError('invalid', 'Enter the business name.')
    if (role === 'brand') return
    if (!data.address?.trim() || !data.area?.trim()) throw new ApiError('invalid', 'Enter the address and the city or area.')
    if (!/^\+[0-9][0-9 ]{7,18}$/.test(data.whatsapp ?? '')) throw new ApiError('invalid', 'Enter the WhatsApp number with its country code, starting with +.')
  }
  const submitRegistration = (role: BusinessRole, businessId: string, data: BusinessInput) => {
    checkBusiness(role, data)
    const change: SubmissionChange = { kind: 'registration', data }
    const summary = summariseChange(change)
    if (role === 'brand' && brandNamed(data.name)) summary.push({ field: 'Check first', to: `Approving gives this account control of the existing ${data.name} page` })
    db.submissions.push({
      id: id('s'), businessId, businessName: data.name, businessRole: role, title: `New ${roleLabel[role].toLowerCase()} account: ${data.name}`,
      change, summary, status: 'pending', createdAt: new Date().toISOString(),
    })
  }
  const approveRegistration = (s: Submission, data: BusinessInput) => {
    if (s.businessRole !== 'brand') {
      const { name, logoUrl, about, address = '', area = '', phone = '', whatsapp = '' } = data
      db.sellers.push({ id: s.businessId, kind: s.businessRole, name, logoUrl, about, address, area, phone, whatsapp, reviewCount: 0 })
      return
    }
    const existing = brandNamed(data.name)
    if (!existing) {
      db.brands.push({ id: s.businessId, name: data.name, logoUrl: data.logoUrl, bio: data.about })
      return
    }
    if (db.users.some((u) => u.businessId === existing.id)) throw new ApiError('invalid', `${existing.name} already has an account that manages it.`)
    // The brand is already in the catalogue, so the account takes it over.
    const pendingId = s.businessId
    for (const u of db.users) if (u.businessId === pendingId) u.businessId = existing.id
    for (const x of db.submissions) if (x.businessId === pendingId) x.businessId = existing.id
  }

  const summariseChange = (change: SubmissionChange): Submission['summary'] => {
    const fields = (data: object): [string, string][] => {
      const entries: [string, string][] = []
      for (const [key, value] of Object.entries(data)) {
        if (value === undefined || value === '') continue
        const text =
          key === 'price' ? formatPrice(value)
          : key === 'mileageKm' ? formatKm(value)
          : key === 'condition' ? conditionLabel[value as Condition]
          : key === 'body' ? bodyLabel[value as Vehicle['body']]
          : key === 'available' ? (value ? 'Yes' : 'No')
          : key === 'images' ? (value.length ? `${value.length} attached` : 'None')
          : key === 'logoUrl' ? 'Image attached'
          : String(value)
        const label = { mileageKm: 'Mileage', logoUrl: 'Logo', whatsapp: 'WhatsApp', images: 'Photos', body: 'Vehicle type' }[key]
          ?? key[0].toUpperCase() + key.slice(1)
        if (!['vehicleId', 'brandId', 'mode'].includes(key)) entries.push([label, text])
      }
      return entries
    }
    const source =
      change.kind === 'registration' ? undefined
      : change.kind === 'vehicle' ? db.vehicles.find((v) => v.id === change.targetId)
      : change.kind === 'offer' ? db.offers.find((o) => o.id === change.targetId)
      : db.brands.find((b) => b.id === change.targetId) ?? db.sellers.find((s) => s.id === change.targetId)
    if (!source) {
      const vehicle = change.kind === 'offer' ? change.newVehicle : undefined
      const { images: _, brandName: __, ...specs } = vehicle ?? {}
      const all = [...(vehicle ? [['Brand', brandLabel(vehicle)] as [string, string]] : []), ...fields(specs), ...fields(change.data)]
      return all.filter(([field, to]) => !(field === 'Photos' && to === 'None')).map(([field, to]) => ({ field, to }))
    }
    const before: Record<string, unknown> = 'bio' in source ? { ...source, about: source.bio } : { ...source }
    const changed = Object.fromEntries(
      Object.entries(change.data).filter(([k, v]) => JSON.stringify(v ?? '') !== JSON.stringify(before[k] ?? '')),
    )
    const old = new Map(fields(Object.fromEntries(Object.keys(changed).map((k) => [k, before[k]]))))
    return fields(changed).map(([field, to]) => ({ field, from: old.get(field), to }))
  }

  const applyChange = (s: Submission) => {
    const { change } = s
    if (change.kind === 'registration') approveRegistration(s, change.data)
    else if (change.kind === 'vehicle') saveVehicle(change.targetId, change.data)
    else if (change.kind === 'offer') {
      const data = { ...change.data }
      if (change.newVehicle) data.vehicleId = addVehicle(change.newVehicle)
      find(db.vehicles, data.vehicleId, 'vehicle')
      if (change.targetId) Object.assign(find(db.offers, change.targetId, 'listing'), data)
      else db.offers.push({ ...data, id: id('offer'), sellerId: s.businessId })
    } else if (s.businessRole === 'brand') {
      const { name, logoUrl, about } = change.data
      Object.assign(find(db.brands, change.targetId, 'brand'), { name, logoUrl, bio: about })
    } else Object.assign(find(db.sellers, change.targetId, 'seller'), change.data)
  }

  const saveVehicle = (vehicleId: string | undefined, input: Vehicle | SubmissionDataVehicle) => {
    find(db.brands, input.brandId, 'brand')
    if (vehicleId) Object.assign(find(db.vehicles, vehicleId, 'vehicle'), input)
    else db.vehicles.push({ ...input, id: `${slug(input.model)}-${id('v')}`, addedAt: new Date().toISOString(), views: 0 })
  }

  /** Adds a seller's vehicle to the catalogue, reusing what is already there. */
  const addVehicle = ({ brandName, ...input }: NewVehicleInput) => {
    const existing = existingVehicle({ brandName, ...input })
    if (existing) return existing.id
    let brandId = input.brandId || brandNamed(brandName ?? '')?.id
    if (!brandId) {
      brandId = id('brand')
      db.brands.push({ id: brandId, name: brandName!.trim(), bio: '' })
    }
    saveVehicle(undefined, { ...input, brandId })
    return db.vehicles.at(-1)!.id
  }

  const removeVehicle = (vehicleId: string) => {
    // Enquiries are kept only while their vehicle exists in this sample.
    const gone = new Set(db.offers.filter((o) => o.vehicleId === vehicleId).map((o) => o.id))
    db.enquiries = db.enquiries.filter((e) => !gone.has(e.offerId))
    db.offers = db.offers.filter((o) => !gone.has(o.id))
    db.vehicleReviews = db.vehicleReviews.filter((r) => r.vehicleId !== vehicleId)
    db.vehicles = db.vehicles.filter((v) => v.id !== vehicleId)
  }

  const adminAction = (action: string) => {
    const admin = requireRole('admin')
    db.log.push({ id: id('log'), admin: admin.name, action, createdAt: new Date().toISOString() })
  }

  const notify = (userId: string, title: string, body: string, link?: string) =>
    db.notifications.push({ id: id('n'), userId, title, body, link, createdAt: new Date().toISOString(), read: false })

  const handlers: Api = {
    async me() { return current() },
    async signIn(email) {
      const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
      if (!user) throw new ApiError('invalid', 'No account uses this email. Check it, or create an account.')
      if (user.banned) throw new ApiError('forbidden', 'This account has been banned.')
      db.sessionUserId = user.id
      return user
    },
    async register({ role, name, email, phone, business }) {
      if (!['customer', 'brand', 'dealership', 'agency'].includes(role)) throw new ApiError('forbidden', 'This account type cannot be created here.')
      if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
        throw new ApiError('invalid', 'An account already uses this email. Sign in instead.')
      }
      const user: User = { id: id('u'), name: name.trim(), email: email.trim(), phone, address: '', role, banned: false }
      if (role !== 'customer') {
        if (!business) throw new ApiError('invalid', 'Enter the business details.')
        user.businessId = id(role)
        submitRegistration(role, user.businessId, business)
      }
      db.users.push(user)
      db.sessionUserId = user.id
      return user
    },
    async signOut() { db.sessionUserId = null },
    async updateProfile(input) { return Object.assign(requireRole(), input) },

    async home() {
      const brand = db.brands.find((b) => b.id === db.featuredBrandId)
      return {
        newest: latest().slice(0, 10).map(summarise),
        featured: brand && { brand, vehicles: latest().filter((v) => v.brandId === brand.id).map(summarise) },
        popular: popular().slice(0, 9).map(summarise),
      }
    },
    async filterOptions() {
      return {
        brands: db.brands.map((b) => ({ id: b.id, name: b.name, models: db.vehicles.filter((v) => v.brandId === b.id).map((v) => v.model) })),
        bodies: [...new Set(db.vehicles.map((v) => v.body))].sort(),
        locations: [...new Set(db.sellers.map((s) => s.area).filter(Boolean))].sort(),
      }
    },
    async searchVehicles(query, filters) {
      if (query.trim()) track((c) => { c.searches = remember(c.searches, query.trim(), 6) })
      const found = matchVehicles(query).filter((v) => matchesFilters(v, filters))
      if (filters.location) found.sort((a, b) => nearest(a) - nearest(b))
      const results = found.map(summarise)
      return filters.sort === 'price' ? cheapest(results, filters.availability === 'rent' ? 'rentFrom' : 'buyFrom') : results
    },
    async searchBrands(query) {
      const q = query.trim().toLowerCase()
      return db.brands.filter((b) => b.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name))
    },
    async searchSellers(query, location) {
      const q = query.trim().toLowerCase()
      return db.sellers
        .filter((s) => `${s.name} ${s.address}`.toLowerCase().includes(q) && (!location || s.area === location))
        .sort(nearestFirst)
    },
    async vehicle(vehicleId) {
      const v = find(db.vehicles, vehicleId, 'vehicle')
      v.views += 1
      track((c) => { c.viewedVehicles = remember(c.viewedVehicles, v.id) })
      const others = popular().filter((o) => o.id !== v.id)
      const sameBody = (a: Vehicle, b: Vehicle) => Number(b.body === v.body) - Number(a.body === v.body)
      return {
        ...summarise(v),
        offers: openOffers(v.id).map(withSeller).sort((a, b) => nearestFirst(a.seller, b.seller)),
        similarModels: others.filter((o) => o.brandId === v.brandId).sort(sameBody).map(summarise),
        otherBrands: others.filter((o) => o.brandId !== v.brandId).sort(sameBody).slice(0, 8).map(summarise),
      }
    },
    async vehicleReviews(vehicleId) {
      find(db.vehicles, vehicleId, 'vehicle')
      const reviews = db.vehicleReviews.filter((r) => r.vehicleId === vehicleId).sort(newest).map((r) => {
        // Follow later changes to the reviewer's name and picture.
        const author = db.users.find((u) => u.id === r.authorId)
        return author ? { ...r, author: author.name, avatarUrl: author.avatarUrl } : r
      })
      const total = reviews.reduce((n, r) => n + r.rating, 0)
      return { reviews, ratingMax: RATING_MAX, average: reviews.length ? Math.round((total / reviews.length) * 10) / 10 : undefined }
    },
    async saveVehicleReview(vehicleId, { rating, text, boughtOrRented }) {
      const user = requireRole('customer')
      find(db.vehicles, vehicleId, 'vehicle')
      if (!Number.isInteger(rating) || rating < 1 || rating > RATING_MAX) throw new ApiError('invalid', 'Choose a rating.')
      if (!text.trim()) throw new ApiError('invalid', 'Write a few words about the car.')
      db.vehicleReviews = db.vehicleReviews.filter((r) => r.vehicleId !== vehicleId || r.authorId !== user.id)
      db.vehicleReviews.push({
        id: id('vr'), vehicleId, authorId: user.id, author: user.name, avatarUrl: user.avatarUrl,
        rating, text: text.trim(), boughtOrRented, createdAt: new Date().toISOString(),
      })
    },
    async brand(brandId, sort) {
      const brand = find(db.brands, brandId, 'brand')
      track((c) => { c.viewedBrands = remember(c.viewedBrands, brand.id) })
      const ordered = sort === 'popularity' ? popular() : sort === 'favorites' ? mostSaved() : latest()
      const vehicles = ordered.filter((v) => v.brandId === brand.id).map(summarise)
      return { brand, vehicles: sort === 'price' ? cheapest(vehicles) : vehicles }
    },
    async seller(sellerId) {
      const s = find(db.sellers, sellerId, 'seller')
      const user = current()
      return {
        ...s,
        offers: db.offers.filter((o) => o.sellerId === s.id && o.available && o.quantity > 0).map(withVehicle),
        reviews: db.reviews.filter((r) => r.sellerId === s.id).sort(newest),
        canReview: !!user && db.reviewRights.includes(`${user.id}:${s.id}`),
        ratingMax: RATING_MAX,
      }
    },
    async addReview(sellerId, rating, text) {
      const user = requireRole('customer')
      const right = `${user.id}:${sellerId}`
      if (!db.reviewRights.includes(right)) throw new ApiError('forbidden', 'You cannot review this business yet.')
      const s = find(db.sellers, sellerId, 'seller')
      db.reviews.push({ id: id('r'), sellerId, author: user.name, rating, text, createdAt: new Date().toISOString() })
      db.reviewRights = db.reviewRights.filter((r) => r !== right)
      const all = db.reviews.filter((r) => r.sellerId === sellerId)
      s.reviewCount = all.length
      s.rating = Math.round((all.reduce((n, r) => n + r.rating, 0) / all.length) * 10) / 10
    },

    async favorites() {
      const saved = customerOf(requireRole('customer')).favorites
      const ids = (kind: FavoriteKind) => saved.filter((key) => key.startsWith(`${kind}:`)).map((key) => key.slice(kind.length + 1))
      const pick = <T extends { id: string }>(list: T[], kind: FavoriteKind) => ids(kind).map((x) => list.find((i) => i.id === x)).filter((x) => x != null)
      return { vehicles: summaries(ids('vehicle')), brands: pick(db.brands, 'brand'), sellers: pick(db.sellers, 'seller') }
    },
    async setFavorite(kind, itemId, saved) {
      const c = customerOf(requireRole('customer'))
      const key = `${kind}:${itemId}`
      if (saved) find<{ id: string }>(kind === 'vehicle' ? db.vehicles : kind === 'brand' ? db.brands : db.sellers, itemId, kind)
      c.favorites = saved ? remember(c.favorites, key, Infinity) : c.favorites.filter((x) => x !== key)
    },
    async history() {
      const c = customerOf(requireRole('customer'))
      return { vehicles: summaries(c.viewedVehicles), brands: c.viewedBrands.map((x) => db.brands.find((b) => b.id === x)).filter((b): b is Brand => !!b) }
    },
    async recommendations() {
      const basedOn = customerOf(requireRole('customer')).searches
      const ids = basedOn.flatMap((s) => matchVehicles(s).map((v) => v.id))
      return { basedOn, vehicles: summaries([...new Set(ids)].slice(0, 12)) }
    },
    async enquiries() {
      const user = requireRole('customer')
      return db.enquiries.filter((e) => e.customerId === user.id).map(expandEnquiry).sort(newest)
    },
    async createEnquiry(input) {
      const user = requireRole('customer')
      const offer = find(db.offers, input.offerId, 'listing')
      if (!offer.available || offer.quantity < 1) throw new ApiError('invalid', 'This vehicle is no longer available.')
      if (offer.mode === 'rent' && (!input.startDate || input.startDate < today() || !input.days || input.days < 1)) {
        throw new ApiError('invalid', 'Choose a start date from today onwards and at least one day.')
      }
      db.enquiries.push({ ...input, id: id('e'), customerId: user.id, createdAt: new Date().toISOString() })
    },
    async notifications() {
      const user = requireRole()
      return db.notifications.filter((n) => n.userId === user.id).sort(newest)
    },
    async markNotificationsRead() {
      const user = requireRole()
      for (const n of db.notifications) if (n.userId === user.id) n.read = true
    },

    async business() {
      const user = requireRole('brand', 'dealership', 'agency')
      const businessId = user.businessId ?? ''
      const submissions = db.submissions.filter((s) => s.businessId === businessId).sort(newest)
      const registration = registrationOf(businessId)
      if (registration?.change.kind === 'registration' && registration.status !== 'approved') {
        return {
          role: user.role as BusinessRole, approval: registration.status, profile: { ...registration.change.data, id: businessId },
          vehicles: [], offers: [], submissions,
        }
      }
      if (user.role === 'brand') {
        const b = find(db.brands, businessId, 'brand')
        return {
          role: 'brand', approval: 'approved', profile: { id: b.id, name: b.name, logoUrl: b.logoUrl, about: b.bio },
          vehicles: latest().filter((v) => v.brandId === b.id).map(summarise), offers: [], submissions,
        }
      }
      const { name, logoUrl, about, address, area, phone, whatsapp } = find(db.sellers, businessId, 'business')
      return {
        role: user.role as BusinessRole, approval: 'approved', profile: { id: businessId, name, logoUrl, about, address, area, phone, whatsapp },
        vehicles: [], offers: db.offers.filter((o) => o.sellerId === businessId).map(withVehicle), submissions,
      }
    },
    async submit(change) {
      const user = requireRole('brand', 'dealership', 'agency')
      const businessId = user.businessId ?? ''
      if (change.kind === 'registration') {
        if (registrationOf(businessId)?.status !== 'rejected') throw new ApiError('invalid', 'These details have already been sent.')
        submitRegistration(user.role as BusinessRole, businessId, change.data)
        return
      }
      if (!businessRecord(user.role, businessId)) throw new ApiError('forbidden', 'An admin has to approve your business first.')
      const owned =
        change.kind === 'business' ? change.targetId === businessId
        : change.kind === 'vehicle' ? user.role === 'brand' && change.data.brandId === businessId
          && (!change.targetId || find(db.vehicles, change.targetId, 'vehicle').brandId === businessId)
        : user.role !== 'brand' && change.data.mode === (user.role === 'agency' ? 'rent' : 'buy')
          && (!change.targetId || find(db.offers, change.targetId, 'listing').sellerId === businessId)
      if (!owned) throw new ApiError('forbidden', 'You can only change your own records.')
      if (change.kind === 'offer' && change.newVehicle) {
        const v = change.newVehicle
        if (change.targetId || !brandLabel(v) || !v.model.trim()) throw new ApiError('invalid', 'Enter the brand and model of the new vehicle.')
        if (existingVehicle(v)) throw new ApiError('invalid', `${brandLabel(v)} ${v.model} ${v.year} is already on the list. Choose it there instead.`)
      }
      const summary = summariseChange(change)
      if (!summary.length) throw new ApiError('invalid', 'Nothing has changed yet.')
      const name = (vehicleId: string) => { const v = summarise(find(db.vehicles, vehicleId, 'vehicle')); return `${v.brand.name} ${v.model}` }
      const title =
        change.kind === 'business' ? 'Business details'
        : change.kind === 'vehicle' ? `${change.targetId ? 'Edit' : 'New vehicle'}: ${change.data.model}`
        : `${change.targetId ? 'Edit listing' : 'New listing'}: ${change.newVehicle ? `${brandLabel(change.newVehicle)} ${change.newVehicle.model}` : name(change.data.vehicleId)}`
      const businessName = user.role === 'brand' ? find(db.brands, businessId, 'brand').name : find(db.sellers, businessId, 'business').name
      db.submissions.push({
        id: id('s'), businessId, businessName, businessRole: user.role as BusinessRole, title, change, summary,
        status: 'pending', createdAt: new Date().toISOString(),
      })
    },

    async adminUsers() { requireRole('admin'); return db.users },
    async adminAddUser(input) {
      requireRole('admin')
      if (db.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) throw new ApiError('invalid', 'An account already uses this email.')
      let businessId: string | undefined
      if (input.role === 'brand') {
        businessId = id('brand')
        db.brands.push({ id: businessId, name: input.name, bio: '' })
      } else if (input.role === 'dealership' || input.role === 'agency') {
        businessId = id('seller')
        db.sellers.push({ id: businessId, kind: input.role, name: input.name, about: '', area: '', address: '', phone: '', whatsapp: '', reviewCount: 0 })
      }
      db.users.push({ ...input, id: id('u'), businessId, phone: '', address: '', banned: false })
      adminAction(`Added user ${input.name}`)
    },
    async adminDeleteUser(userId) {
      const admin = requireRole('admin')
      if (admin.id === userId) throw new ApiError('invalid', 'You cannot delete the account you are signed in with.')
      const user = find(db.users, userId, 'user')
      db.users = db.users.filter((u) => u.id !== userId)
      db.submissions = db.submissions.filter((s) => s.businessId !== user.businessId || s.change.kind !== 'registration' || s.status !== 'pending')
      adminAction(`Deleted user ${user.name}`)
    },
    async adminSetBanned(userId, banned) {
      const admin = requireRole('admin')
      if (admin.id === userId) throw new ApiError('invalid', 'You cannot ban the account you are signed in with.')
      const user = find(db.users, userId, 'user')
      user.banned = banned
      adminAction(`${banned ? 'Banned' : 'Lifted the ban on'} user ${user.name}`)
    },
    async adminSaveBrand(brandId, input) {
      requireRole('admin')
      if (brandId) Object.assign(find(db.brands, brandId, 'brand'), input)
      else db.brands.push({ ...input, id: `${slug(input.name)}-${id('b')}` })
      adminAction(`${brandId ? 'Edited' : 'Added'} brand ${input.name}`)
    },
    async adminDeleteBrand(brandId) {
      requireRole('admin')
      const brand = find(db.brands, brandId, 'brand')
      if (db.vehicles.some((v) => v.brandId === brandId)) throw new ApiError('invalid', `Delete ${brand.name}'s vehicles first.`)
      if (db.users.some((u) => u.businessId === brandId)) throw new ApiError('invalid', `Delete the account that manages ${brand.name} first.`)
      db.brands = db.brands.filter((b) => b.id !== brandId)
      adminAction(`Deleted brand ${brand.name}`)
    },
    async adminSetFeaturedBrand(brandId) {
      requireRole('admin')
      db.featuredBrandId = find(db.brands, brandId, 'brand').id
      adminAction(`Featured ${find(db.brands, brandId, 'brand').name} on the homepage`)
    },
    async adminSaveVehicle(vehicleId, input) {
      requireRole('admin')
      saveVehicle(vehicleId, input)
      adminAction(`${vehicleId ? 'Edited' : 'Added'} vehicle ${input.model}`)
    },
    async adminDeleteVehicle(vehicleId) {
      requireRole('admin')
      const { model } = find(db.vehicles, vehicleId, 'vehicle')
      removeVehicle(vehicleId)
      adminAction(`Deleted vehicle ${model}`)
    },
    async adminSubmissions() { requireRole('admin'); return [...db.submissions].sort(newest) },
    async adminDecide(submissionId, approve) {
      requireRole('admin')
      const s = find(db.submissions, submissionId, 'submission')
      if (s.status !== 'pending') throw new ApiError('invalid', 'This submission has already been decided.')
      if (approve) applyChange(s)
      s.status = approve ? 'approved' : 'rejected'
      const registration = s.change.kind === 'registration'
      const outcome = registration
        ? (approve ? 'Your public page is live and you can add listings.' : 'Check your details on the dashboard and send them again.')
        : approve ? 'The change is now live.' : 'The change was not published.'
      for (const u of db.users.filter((x) => x.businessId === s.businessId)) {
        notify(u.id, `${s.title} was ${s.status}`, outcome, registration ? '/dashboard' : '/dashboard?tab=submissions')
      }
      adminAction(`${approve ? 'Approved' : 'Rejected'} "${s.title}" from ${s.businessName}`)
    },
    async adminEnquiries() { requireRole('admin'); return db.enquiries.map(expandEnquiry).sort(newest) },
    async adminLog() { requireRole('admin'); return [...db.log].sort(newest) },
  }

  // Calls run one at a time. Each is saved if it succeeds and rolled back if it
  // throws, and callers only ever receive copies of the stored records.
  let queue: Promise<unknown> = Promise.resolve()
  const run = async (handler: (...a: unknown[]) => Promise<unknown>, args: unknown[]) => {
    const before = structuredClone(db)
    try {
      const result = await handler(...structuredClone(args))
      save()
      return structuredClone(result)
    } catch (error) {
      db = before
      throw error
    }
  }
  const queued = (handler: (...a: unknown[]) => Promise<unknown>) => (...args: unknown[]) => {
    const result = queue.then(() => run(handler, args))
    queue = result.catch(() => undefined)
    return result
  }
  return Object.fromEntries(
    Object.entries(handlers).map(([name, handler]) => [name, queued(handler as (...a: unknown[]) => Promise<unknown>)]),
  ) as unknown as Api
}

type SubmissionDataVehicle = Extract<SubmissionChange, { kind: 'vehicle' }>['data']
