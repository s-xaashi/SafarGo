/**
 * SAMPLE DATA for development. Sellers, people, prices, stock, ratings and
 * addresses are invented. Phone numbers use the 555-01xx range reserved for
 * fiction, so no WhatsApp chat started from the sample can reach a real person.
 */
import {
  siBmw, siFord, siHonda, siHyundai, siNissan, siSuzuki, siToyota, siVolkswagen, type SimpleIcon,
} from 'simple-icons'
import type {
  BodyType, Brand, LogEntry, Notification, Offer, Review, Seller, Submission, User, Vehicle, VehicleReview,
} from '../types'
import { carArt } from './carArt'

export interface StoredReview extends Review { sellerId: string }
export interface StoredVehicleReview extends VehicleReview { vehicleId: string }
export interface StoredEnquiry {
  id: string; customerId: string; offerId: string; createdAt: string; startDate?: string; days?: number
}
export interface Customer {
  /** `kind:id`, such as `vehicle:jimny` or `seller:harbour-motors`. */
  favorites: string[]; viewedVehicles: string[]; viewedBrands: string[]; searches: string[]
}

export interface Db {
  version: number
  sessionUserId: string | null
  featuredBrandId: string
  users: User[]
  brands: Brand[]
  sellers: Seller[]
  vehicles: Vehicle[]
  offers: Offer[]
  reviews: StoredReview[]
  vehicleReviews: StoredVehicleReview[]
  /** `userId:sellerId` pairs allowed to leave a review. */
  reviewRights: string[]
  customers: Record<string, Customer>
  enquiries: StoredEnquiry[]
  notifications: (Notification & { userId: string })[]
  submissions: Submission[]
  log: LogEntry[]
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

const logo = (icon: SimpleIcon) =>
  `data:image/svg+xml,${encodeURIComponent(icon.svg.replace('<svg ', `<svg fill="#${icon.hex === 'FFFFFF' ? '111111' : icon.hex}" `))}`

const brands: Brand[] = [
  { id: 'toyota', name: 'Toyota', logoUrl: logo(siToyota), bio: 'Toyota Motor Corporation was founded in Japan in 1937 by Kiichiro Toyoda, growing out of his family\'s automatic loom business. It is known for long-lasting everyday cars and hard-working off-roaders.' },
  { id: 'nissan', name: 'Nissan', logoUrl: logo(siNissan), bio: 'Nissan was established in Yokohama, Japan, in 1933. Its range runs from family crossovers to the Patrol off-roader and the long line of Z sports cars.' },
  { id: 'hyundai', name: 'Hyundai', logoUrl: logo(siHyundai), bio: 'Hyundai Motor Company was founded in Seoul, South Korea, in 1967 by Chung Ju-yung, and has grown into one of the largest carmakers in the world.' },
  { id: 'honda', name: 'Honda', logoUrl: logo(siHonda), bio: 'Soichiro Honda founded the company in Japan in 1948. It began with motorcycles and moved into cars in the 1960s.' },
  { id: 'suzuki', name: 'Suzuki', logoUrl: logo(siSuzuki), bio: 'Suzuki started as a loom maker in Hamamatsu, Japan, in 1909 and built its first car, the Suzulight, in 1955. It specialises in small, light vehicles.' },
  { id: 'ford', name: 'Ford', logoUrl: logo(siFord), bio: 'Henry Ford founded the Ford Motor Company in Michigan, USA, in 1903. The company made car ownership common with the Model T.' },
  { id: 'bmw', name: 'BMW', logoUrl: logo(siBmw), bio: 'BMW traces its history to 1916 in Munich, Germany, where it first made aircraft engines. It has built cars since 1928.' },
  { id: 'volkswagen', name: 'Volkswagen', logoUrl: logo(siVolkswagen), bio: 'Volkswagen was founded in Germany in 1937 and is based in Wolfsburg. The Beetle made its name; the Golf took over in 1974.' },
]

type Row = [id: string, brandId: string, model: string, year: number, body: BodyType, transmission: string, fuel: string, engine: string, hp: number, paint: string, addedDaysAgo: number, views: number, background: string]

const vehicleRows: Row[] = [
  ['corolla', 'toyota', 'Corolla', 2023, 'sedan', 'Automatic', 'Petrol', '2.0 L 4-cylinder', 169, '#b9321f', 2, 1840, 'The Corolla has been in production since 1966 and is the best-selling car nameplate in the world. Each generation has kept the same aim: simple, dependable transport.'],
  ['land-cruiser', 'toyota', 'Land Cruiser', 2022, 'suv', 'Automatic', 'Petrol', '3.5 L twin-turbo V6', 409, '#e9e7e1', 21, 3120, 'The Land Cruiser story starts in 1951 with the Toyota BJ, making it Toyota\'s longest-running name. The 300 series arrived in 2021 and replaced the V8 with a turbocharged V6.'],
  ['hilux', 'toyota', 'Hilux', 2021, 'pickup', 'Manual', 'Diesel', '2.8 L turbo-diesel', 201, '#c3c7cc', 34, 2410, 'Toyota has sold the Hilux since 1968. It earned its reputation as a work truck that keeps going on poor roads and with little maintenance.'],
  ['rav4', 'toyota', 'RAV4 Hybrid', 2023, 'suv', 'Automatic', 'Hybrid', '2.5 L 4-cylinder hybrid', 219, '#4c6272', 9, 1330, 'When it launched in 1994 the RAV4 was one of the first compact SUVs built on a car platform, a formula most of the industry has since followed.'],
  ['hiace', 'toyota', 'HiAce', 2020, 'van', 'Manual', 'Diesel', '2.8 L turbo-diesel', 174, '#f0f0ee', 48, 980, 'The HiAce has carried passengers and cargo since 1967 and is a familiar minibus and delivery van in much of the world.'],
  ['patrol', 'nissan', 'Patrol', 2022, 'suv', 'Automatic', 'Petrol', '5.6 L V8', 400, '#202226', 12, 2660, 'Nissan has built the Patrol since 1951. It grew from a simple military-style 4x4 into a large family SUV that still handles sand and rough ground.'],
  ['z', 'nissan', 'Z', 2023, 'coupe', 'Manual', 'Petrol', '3.0 L twin-turbo V6', 400, '#e0a800', 5, 2050, 'The Z line goes back to the Datsun 240Z of 1969. The current car keeps the recipe: two seats, a six-cylinder engine and rear-wheel drive.'],
  ['x-trail', 'nissan', 'X-Trail', 2021, 'suv', 'Automatic', 'Petrol', '2.5 L 4-cylinder', 169, '#7c2430', 40, 870, 'The X-Trail arrived in 2000 as Nissan\'s practical mid-size SUV and has been one of the brand\'s best-known family cars since.'],
  ['tucson', 'hyundai', 'Tucson', 2023, 'suv', 'Automatic', 'Petrol', '2.5 L 4-cylinder', 187, '#2f5d8a', 1, 1520, 'Hyundai introduced the Tucson in 2004. The fourth generation is easy to spot by the running lights hidden in its grille.'],
  ['elantra', 'hyundai', 'Elantra', 2022, 'sedan', 'Automatic', 'Petrol', '2.0 L 4-cylinder', 147, '#aeb4ba', 27, 910, 'The Elantra has been Hyundai\'s compact sedan since 1990. In some markets it is sold as the Avante.'],
  ['civic', 'honda', 'Civic', 2022, 'hatchback', 'Automatic', 'Petrol', '1.5 L turbo 4-cylinder', 180, '#2a4d8f', 16, 1710, 'The first Civic appeared in 1972 and became known for good fuel economy during the oil crisis that followed.'],
  ['swift', 'suzuki', 'Swift', 2021, 'hatchback', 'Manual', 'Petrol', '1.2 L 4-cylinder', 82, '#d8432b', 30, 1190, 'The Swift is Suzuki\'s small hatchback. It is light, easy to park and inexpensive to run.'],
  ['jimny', 'suzuki', 'Jimny', 2022, 'suv', 'Manual', 'Petrol', '1.5 L 4-cylinder', 101, '#65734a', 7, 2230, 'Suzuki has made the Jimny since 1970. Its small size, separate chassis and low-range gearing let it go where bigger 4x4s struggle.'],
  ['mustang', 'ford', 'Mustang GT', 2022, 'coupe', 'Automatic', 'Petrol', '5.0 L V8', 450, '#c81d1d', 14, 2890, 'The Mustang was unveiled in April 1964 and was popular enough to give its name to a whole class of "pony cars".'],
  ['ranger', 'ford', 'Ranger', 2023, 'pickup', 'Automatic', 'Diesel', '2.0 L bi-turbo diesel', 210, '#c4551d', 3, 1460, 'The Ranger is Ford\'s mid-size pickup, developed largely in Australia and sold in most markets outside North America with diesel power.'],
  ['3-series', 'bmw', '330i', 2022, 'sedan', 'Automatic', 'Petrol', '2.0 L turbo 4-cylinder', 255, '#27457a', 19, 1980, 'The 3 Series has been BMW\'s compact sedan since 1975 and is often the car others in its class are measured against.'],
  ['x5', 'bmw', 'X5', 2021, 'suv', 'Automatic', 'Petrol', '3.0 L turbo 6-cylinder', 335, '#8d9298', 37, 1650, 'BMW launched its first SUV, the X5, in 1999. It was designed to drive more like a car than the off-roaders of its day.'],
  ['golf', 'volkswagen', 'Golf', 2021, 'hatchback', 'Automatic', 'Petrol', '1.5 L turbo 4-cylinder', 148, '#e6e8ea', 24, 1290, 'The Golf replaced the Beetle as Volkswagen\'s main car in 1974 and set the pattern for the modern family hatchback.'],
]

const vehicles: Vehicle[] = vehicleRows.map(
  ([id, brandId, model, year, body, transmission, fuel, engine, horsepower, paint, added, views, background]) => ({
    id, brandId, model, year, body, transmission, fuel, engine, horsepower, background, views,
    addedAt: daysAgo(added),
    images: (['side', 'front', 'rear', 'wheel'] as const).map((view) => carArt(body, paint, view)),
  }),
)

const seller = (
  id: string, kind: Seller['kind'], name: string, area: string, address: string, line: string,
  distanceKm: number, rating: number, reviewCount: number, about: string,
): Seller => ({
  id, kind, name, area, address, about, distanceKm, rating, reviewCount,
  phone: `+1 202 555 01${line}`, whatsapp: `+1 202 555 01${line}`,
})

const sellers: Seller[] = [
  seller('harbour-motors', 'dealership', 'Harbour Motors', 'Harbour', '14 Quay Road, Harbour', '10', 2.4, 4.6, 3, 'New and used family cars, with a workshop on site.'),
  seller('northgate-autos', 'dealership', 'Northgate Autos', 'Northgate', '220 North Avenue, Northgate', '11', 5.1, 4.2, 2, 'A large used-car yard with fresh stock every week.'),
  seller('summit-4x4', 'dealership', 'Summit 4x4', 'Airport Road', '8 Airport Road', '12', 9.8, 4.8, 2, 'Specialists in off-roaders and pickups.'),
  seller('coastline-rentals', 'agency', 'Coastline Rentals', 'Harbour', '3 Marina Walk, Harbour', '13', 2.9, 4.7, 2, 'Daily rentals, from small hatchbacks to seven-seat SUVs.'),
  seller('airport-car-hire', 'agency', 'Airport Car Hire', 'Airport Road', 'Terminal Car Park, Airport Road', '14', 11.2, 4.1, 1, 'Collect and return at the airport.'),
]

type OfferRow = [vehicleId: string, sellerId: string, condition: 'new' | 'used', price: number, km: number, quantity: number]
const saleRows: OfferRow[] = [
  ['corolla', 'harbour-motors', 'new', 24500, 0, 6], ['corolla', 'northgate-autos', 'used', 18900, 32000, 2], ['corolla', 'harbour-motors', 'used', 19800, 21500, 1],
  ['land-cruiser', 'summit-4x4', 'new', 92000, 0, 2], ['land-cruiser', 'northgate-autos', 'used', 78500, 41000, 1],
  ['hilux', 'summit-4x4', 'used', 31500, 58000, 3], ['rav4', 'harbour-motors', 'new', 34800, 0, 4],
  ['hiace', 'northgate-autos', 'used', 27400, 96000, 2], ['patrol', 'summit-4x4', 'new', 76900, 0, 3], ['patrol', 'summit-4x4', 'used', 61200, 38000, 1],
  ['z', 'harbour-motors', 'new', 44600, 0, 1], ['x-trail', 'northgate-autos', 'used', 21700, 47000, 2],
  ['tucson', 'harbour-motors', 'new', 30200, 0, 5], ['tucson', 'northgate-autos', 'used', 25900, 18000, 1], ['elantra', 'northgate-autos', 'used', 16800, 36000, 3],
  ['civic', 'harbour-motors', 'used', 22300, 27000, 2], ['swift', 'northgate-autos', 'used', 9900, 44000, 4], ['jimny', 'summit-4x4', 'new', 23700, 0, 3],
  ['mustang', 'harbour-motors', 'used', 41900, 19000, 1], ['ranger', 'summit-4x4', 'new', 39800, 0, 4],
  ['3-series', 'harbour-motors', 'used', 36400, 29000, 2], ['x5', 'northgate-autos', 'used', 52800, 45000, 1],
]
const rentRows: OfferRow[] = [
  ['corolla', 'coastline-rentals', 'used', 42, 28000, 4], ['corolla', 'airport-car-hire', 'used', 48, 15000, 6], ['land-cruiser', 'coastline-rentals', 'used', 160, 22000, 2],
  ['hiace', 'airport-car-hire', 'used', 85, 61000, 3], ['tucson', 'coastline-rentals', 'used', 65, 19000, 3], ['swift', 'coastline-rentals', 'used', 29, 37000, 5],
  ['golf', 'airport-car-hire', 'used', 39, 33000, 4], ['jimny', 'coastline-rentals', 'used', 55, 14000, 2], ['x5', 'airport-car-hire', 'used', 140, 26000, 1], ['mustang', 'coastline-rentals', 'used', 175, 12000, 1],
]
/** A few listings with the seller's own pictures and words. */
const listingExtras: Record<string, Pick<Offer, 'images' | 'description'>> = {
  'corolla:northgate-autos:used': {
    images: (['side', 'front', 'rear'] as const).map((view) => carArt('sedan', '#dfe3e6', view)),
    description: 'White, one previous owner, serviced every 10,000 km. Small scratch on the rear bumper.',
  },
  'swift:coastline-rentals:used': {
    images: (['side', 'rear'] as const).map((view) => carArt('hatchback', '#2a4d8f', view)),
    description: 'Blue, air conditioning, unlimited mileage inside the city. Collect with a full tank.',
  },
}
const offers: Offer[] = [
  ...saleRows.map((r) => ({ mode: 'buy' as const, r })), ...rentRows.map((r) => ({ mode: 'rent' as const, r })),
].map(({ mode, r: [vehicleId, sellerId, condition, price, mileageKm, quantity] }, i) => ({
  id: `offer-${i + 1}`, vehicleId, sellerId, mode, condition, price, mileageKm, quantity, available: true,
  ...(listingExtras[`${vehicleId}:${sellerId}:${condition}`] ?? { images: [], description: '' }),
}))

const user = (id: string, name: string, role: User['role'], email: string, businessId?: string): User => ({
  id, name, role, email, businessId, phone: '', address: '', banned: false,
})

const users: User[] = [
  { ...user('u-customer', 'Sample Customer', 'customer', 'customer@example.com'), phone: '+1 202 555 0120', address: '5 Garden Street, Northgate' },
  user('u-brand', 'Toyota brand team', 'brand', 'brand@example.com', 'toyota'),
  user('u-dealer', 'Harbour Motors', 'dealership', 'dealer@example.com', 'harbour-motors'),
  user('u-agency', 'Coastline Rentals', 'agency', 'agency@example.com', 'coastline-rentals'),
  user('u-admin', 'Sample Admin', 'admin', 'admin@example.com'),
]

/** Offered as one-click sign-ins, because the sample has no real passwords. */
export const sampleAccounts = users.map(({ email, role }) => ({ email, role }))

const review = (id: string, sellerId: string, author: string, rating: number, ago: number, text: string): StoredReview => ({
  id, sellerId, author, rating, text, createdAt: daysAgo(ago),
})

type VehicleReviewRow = [vehicleId: string, reviewer: string, rating: number, ago: number, boughtOrRented: boolean, text: string]
const vehicleReviewRows: VehicleReviewRow[] = [
  ['corolla', 'K', 5, 3, true, 'Easy to drive and cheap to run. I have had it for a few months and it has only needed an oil change.'],
  ['corolla', 'L', 4, 11, true, 'Rented it for a week. Comfortable in town, a little noisy at high speed.'],
  ['corolla', 'M', 3, 20, false, 'I sat in one at the showroom. The cabin is tidy, but the back seat felt tighter than I expected.'],
  ['corolla', 'N', 5, 38, true, 'Second Corolla in our family. Parts are easy to find and every mechanic knows the car.'],
  ['corolla', 'O', 4, 52, false, 'A friend drives one every day and likes it. Considering it for my next car.'],
  ['land-cruiser', 'P', 5, 8, true, 'Took it off-road for four days with luggage and five people, and it never struggled. It does use a lot of fuel, so plan for that.'],
  ['land-cruiser', 'Q', 4, 27, false, 'Impressive car, but the price puts it out of my reach.'],
  ['jimny', 'R', 5, 6, true, 'Great fun on rough tracks. Very little luggage space.'],
  ['tucson', 'S', 4, 14, true, 'Smooth ride and a clear screen. The hidden lights look good at night.'],
  ['swift', 'T', 4, 19, true, 'Small, light and easy to park. Exactly what I needed for the city.'],
]
const vehicleReviews: StoredVehicleReview[] = vehicleReviewRows.map(([vehicleId, letter, rating, ago, boughtOrRented, text], i) => ({
  id: `vr${i + 1}`, vehicleId, authorId: `sample-${letter}`, author: `Reviewer ${letter}`, rating, text, boughtOrRented, createdAt: daysAgo(ago),
}))

/** Other customers' saved cars, so that sorting by favorites has something to sort. */
const otherCustomers: Record<string, Customer> = Object.fromEntries(
  [['hilux', 'jimny', 'corolla'], ['hilux', 'patrol', 'corolla'], ['hilux', 'mustang', 'land-cruiser'], ['z', 'patrol', '3-series']]
    .map((ids, i) => [`sample-${i + 1}`, { favorites: ids.map((x) => `vehicle:${x}`), viewedVehicles: [], viewedBrands: [], searches: [] }]),
)

export function seed(): Db {
  const pastStart = daysAgo(6).slice(0, 10)
  const corollaRental = offers.find((o) => o.vehicleId === 'swift' && o.mode === 'rent')!
  const tucsonSale = offers.find((o) => o.vehicleId === 'tucson' && o.mode === 'buy')!
  const jimny = vehicles.find((v) => v.id === 'jimny')!
  return structuredClone({
    version: 4,
    sessionUserId: null,
    featuredBrandId: 'toyota',
    users, brands, sellers, vehicles, offers,
    reviews: [
      review('r1', 'harbour-motors', 'Reviewer A', 5, 12, 'The car matched the listing and the paperwork was ready when I arrived.'),
      review('r2', 'harbour-motors', 'Reviewer B', 4, 40, 'Fair price. They let me have it checked by my own mechanic first.'),
      review('r3', 'harbour-motors', 'Reviewer C', 5, 66, 'Quick replies on WhatsApp.'),
      review('r4', 'northgate-autos', 'Reviewer D', 4, 25, 'Good choice of used cars. The yard gets busy on weekends.'),
      review('r5', 'northgate-autos', 'Reviewer E', 4, 71, 'Straightforward to deal with.'),
      review('r6', 'summit-4x4', 'Reviewer F', 5, 18, 'They know their off-roaders and explained the service history.'),
      review('r7', 'summit-4x4', 'Reviewer G', 5, 55, 'Took the truck on a proper test drive before deciding.'),
      review('r8', 'coastline-rentals', 'Reviewer H', 5, 9, 'Clean car, simple handover.'),
      review('r9', 'coastline-rentals', 'Reviewer I', 4, 33, 'Pickup took a little longer than planned, otherwise fine.'),
      review('r10', 'airport-car-hire', 'Reviewer J', 4, 21, 'Handy location right by the terminal.'),
    ],
    vehicleReviews,
    reviewRights: ['u-customer:coastline-rentals'],
    customers: {
      'u-customer': {
        favorites: ['vehicle:jimny', 'vehicle:z', 'brand:suzuki', 'seller:coastline-rentals'], viewedVehicles: ['jimny', 'corolla', 'z'], viewedBrands: ['suzuki', 'toyota'], searches: ['SUV', 'Toyota'],
      },
      ...otherCustomers,
    },
    enquiries: [
      { id: 'e1', customerId: 'u-customer', offerId: corollaRental.id, createdAt: daysAgo(9), startDate: pastStart, days: 3 },
      { id: 'e2', customerId: 'u-customer', offerId: tucsonSale.id, createdAt: daysAgo(2) },
    ],
    notifications: [
      { id: 'n1', userId: 'u-customer', title: 'Your rental dates have passed', body: 'The Suzuki Swift you asked Coastline Rentals about was due to start already. Choose new dates to ask again.', link: '/account?tab=enquiries', createdAt: daysAgo(5), read: false },
      { id: 'n2', userId: 'u-customer', title: 'Suzuki Jimny is available again', body: 'Coastline Rentals has 2 to rent.', link: '/vehicles/jimny', createdAt: daysAgo(3), read: false },
    ],
    submissions: [
      {
        id: 's1', businessId: 'coastline-rentals', businessName: 'Coastline Rentals', businessRole: 'agency', title: 'New listing: Suzuki Jimny', status: 'approved', createdAt: daysAgo(4),
        change: { kind: 'offer', data: { vehicleId: jimny.id, mode: 'rent', condition: 'used', price: 55, mileageKm: 14000, quantity: 2, available: true, images: [], description: '' } },
        summary: [{ field: 'Price per day', to: '$55' }, { field: 'Quantity', to: '2' }],
      },
      {
        id: 's2', businessId: 'harbour-motors', businessName: 'Harbour Motors', businessRole: 'dealership', title: 'New listing: Volkswagen Golf', status: 'pending', createdAt: daysAgo(1),
        change: { kind: 'offer', data: { vehicleId: 'golf', mode: 'buy', condition: 'used', price: 19400, mileageKm: 31000, quantity: 1, available: true, images: [], description: '' } },
        summary: [{ field: 'Condition', to: 'Used' }, { field: 'Price', to: '$19,400' }, { field: 'Quantity', to: '1' }, { field: 'Mileage', to: '31,000 km' }],
      },
    ],
    log: [{ id: 'l1', admin: 'Sample Admin', action: 'Approved "New listing: Suzuki Jimny" from Coastline Rentals', createdAt: daysAgo(3) }],
  } satisfies Db)
}
