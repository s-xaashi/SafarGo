export type Role = 'customer' | 'brand' | 'dealership' | 'agency' | 'admin'
export type BusinessRole = 'brand' | 'dealership' | 'agency'
export type BodyType = 'sedan' | 'hatchback' | 'coupe' | 'suv' | 'pickup' | 'van'
export type Condition = 'new' | 'used'
/** What someone can sign up as. Admin accounts are only made by an admin. */
export type SignUpRole = 'customer' | BusinessRole
/** `buy` offers are sold by dealerships, `rent` offers are let by rental agencies. */
export type DealMode = 'buy' | 'rent'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  phone: string
  address: string
  avatarUrl?: string
  banned: boolean
  /** Brand id for brand accounts, seller id for dealerships and agencies. */
  businessId?: string
}

export interface Brand {
  id: string
  name: string
  logoUrl?: string
  bannerUrl?: string
  bio: string
}

export interface Seller {
  id: string
  kind: 'dealership' | 'agency'
  name: string
  logoUrl?: string
  about: string
  area: string
  address: string
  phone: string
  /** Full international number. The only contact channel for closing a deal. */
  whatsapp: string
  distanceKm?: number
  rating?: number
  reviewCount: number
}

export interface VehicleInput {
  brandId: string
  model: string
  year: number
  body: BodyType
  transmission: string
  fuel: string
  engine: string
  horsepower: number
  background: string
  images: string[]
}

export interface Vehicle extends VehicleInput {
  id: string
  addedAt: string
  views: number
}

/** What a card needs. Prices and quantities are summarised by the backend. */
export interface VehicleSummary extends Vehicle {
  brand: Brand
  buyFrom?: number
  rentFrom?: number
  conditions: Condition[]
  quantity: number
}

export interface OfferInput {
  vehicleId: string
  mode: DealMode
  condition: Condition
  /** Sale price, or price per day for rentals. */
  price: number
  mileageKm: number
  quantity: number
  available: boolean
  /** The seller's own photos of this vehicle. */
  images: string[]
  description: string
}

export interface Offer extends OfferInput {
  id: string
  sellerId: string
}

export interface OfferWithSeller extends Offer {
  seller: Seller
}

export interface OfferWithVehicle extends Offer {
  vehicle: VehicleSummary
}

export interface VehicleDetail extends VehicleSummary {
  offers: OfferWithSeller[]
  similarModels: VehicleSummary[]
  otherBrands: VehicleSummary[]
}

export type SearchType = 'cars' | 'brands' | 'dealerships'

export interface Filters {
  minPrice?: number
  maxPrice?: number
  condition?: Condition
  minHp?: number
  brand?: string
  model?: string
  body?: BodyType
  location?: string
  availability?: 'buy' | 'rent' | 'both'
  /** Lowest price first. Most relevant first when left out. */
  sort?: 'price'
}

export interface FilterOptions {
  brands: { id: string; name: string; models: string[] }[]
  bodies: BodyType[]
  locations: string[]
}

export interface Home {
  newest: VehicleSummary[]
  featured?: { brand: Brand; vehicles: VehicleSummary[] }
  popular: VehicleSummary[]
}

/** `price` is lowest first; `favorites` is saved by the most customers first. */
export type BrandSort = 'latest' | 'price' | 'favorites' | 'popularity'

export type FavoriteKind = 'vehicle' | 'brand' | 'seller'

export interface Favorites {
  vehicles: VehicleSummary[]
  brands: Brand[]
  sellers: Seller[]
}

/**
 * A record that a customer opened a WhatsApp chat about a vehicle. SafarGo does
 * not know what was agreed afterwards, so there is no transaction status.
 */
export interface EnquiryInput {
  offerId: string
  startDate?: string
  days?: number
}

export interface Enquiry extends EnquiryInput {
  id: string
  customerId: string
  createdAt: string
  returnDate?: string
  /** Set by the backend once a rental's requested start date has gone by. */
  datesPassed: boolean
  offer: OfferWithSeller
  vehicle: VehicleSummary
  customerName: string
}

export interface Review {
  id: string
  author: string
  rating: number
  text: string
  createdAt: string
}

export interface VehicleReviewInput {
  rating: number
  text: string
  /** The reviewer's own statement. SafarGo cannot confirm it. */
  boughtOrRented: boolean
}

export interface VehicleReview extends Review, VehicleReviewInput {
  authorId: string
  avatarUrl?: string
}

export interface VehicleReviews {
  /** Newest first. */
  reviews: VehicleReview[]
  average?: number
  ratingMax: number
}

export interface SellerDetail extends Seller {
  offers: OfferWithVehicle[]
  reviews: Review[]
  /** Decided by the backend. The review form is hidden when false. */
  canReview: boolean
  ratingMax: number
}

export interface Notification {
  id: string
  title: string
  body: string
  link?: string
  createdAt: string
  read: boolean
}

export interface BusinessInput {
  name: string
  logoUrl?: string
  about: string
  address?: string
  /** City or district, used by the location filter. */
  area?: string
  phone?: string
  whatsapp?: string
}

/** A model that is not in the catalogue yet. `brandId` is empty for a brand that is not either. */
export interface NewVehicleInput extends VehicleInput {
  brandName?: string
}

export interface RegisterInput {
  role: SignUpRole
  name: string
  email: string
  phone: string
  password: string
  /** Required for every role except customer. */
  business?: BusinessInput
}

export type SubmissionChange =
  /** A new business account. Its public page exists only after approval. */
  | { kind: 'registration'; data: BusinessInput }
  | { kind: 'vehicle'; targetId?: string; data: VehicleInput }
  | { kind: 'offer'; targetId?: string; data: OfferInput; newVehicle?: NewVehicleInput }
  | { kind: 'business'; targetId: string; data: BusinessInput }

export interface Submission {
  id: string
  businessId: string
  businessName: string
  businessRole: BusinessRole
  title: string
  change: SubmissionChange
  /** Readable list of what will change, for the reviewer and the submitter. */
  summary: { field: string; from?: string; to: string }[]
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export interface Business {
  role: BusinessRole
  /** Until approved, the business is not public and cannot submit listings. */
  approval: Submission['status']
  profile: BusinessInput & { id: string }
  /** Brand accounts only. */
  vehicles: VehicleSummary[]
  /** Dealerships and agencies only. */
  offers: OfferWithVehicle[]
  submissions: Submission[]
}

export interface LogEntry {
  id: string
  admin: string
  action: string
  createdAt: string
}

export interface History {
  vehicles: VehicleSummary[]
  brands: Brand[]
}

export interface Recommendations {
  /** The searches these results come from, newest first. */
  basedOn: string[]
  vehicles: VehicleSummary[]
}

export type ApiErrorCode = 'unauthenticated' | 'forbidden' | 'not_found' | 'invalid' | 'network'

export class ApiError extends Error {
  code: ApiErrorCode
  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

export type ProfileInput = Pick<User, 'name' | 'phone' | 'address' | 'avatarUrl'>
export type NewUser = Pick<User, 'name' | 'email' | 'role'>

/** Everything the interface needs from a backend. */
export interface Api {
  me(): Promise<User | null>
  signIn(email: string, password: string): Promise<User>
  /** Signs the new user in. Business accounts wait for an admin's approval. */
  register(input: RegisterInput): Promise<User>
  signOut(): Promise<void>
  updateProfile(input: ProfileInput): Promise<User>

  home(): Promise<Home>
  filterOptions(): Promise<FilterOptions>
  searchVehicles(query: string, filters: Filters): Promise<VehicleSummary[]>
  searchBrands(query: string): Promise<Brand[]>
  /** Dealerships and rental agencies, nearest first. */
  searchSellers(query: string, location?: string): Promise<Seller[]>
  vehicle(id: string): Promise<VehicleDetail>
  vehicleReviews(vehicleId: string): Promise<VehicleReviews>
  /** Adds the customer's review of a vehicle, or replaces the one they have. */
  saveVehicleReview(vehicleId: string, input: VehicleReviewInput): Promise<void>
  brand(id: string, sort: BrandSort): Promise<{ brand: Brand; vehicles: VehicleSummary[] }>
  seller(id: string): Promise<SellerDetail>
  addReview(sellerId: string, rating: number, text: string): Promise<void>

  favorites(): Promise<Favorites>
  setFavorite(kind: FavoriteKind, id: string, saved: boolean): Promise<void>
  history(): Promise<History>
  recommendations(): Promise<Recommendations>
  enquiries(): Promise<Enquiry[]>
  createEnquiry(input: EnquiryInput): Promise<void>
  notifications(): Promise<Notification[]>
  markNotificationsRead(): Promise<void>

  business(): Promise<Business>
  submit(change: SubmissionChange): Promise<void>

  adminUsers(): Promise<User[]>
  adminAddUser(input: NewUser): Promise<void>
  adminDeleteUser(id: string): Promise<void>
  adminSetBanned(id: string, banned: boolean): Promise<void>
  adminSaveBrand(id: string | undefined, input: Omit<Brand, 'id'>): Promise<void>
  adminDeleteBrand(id: string): Promise<void>
  adminSetFeaturedBrand(id: string): Promise<void>
  adminSaveVehicle(id: string | undefined, input: VehicleInput): Promise<void>
  adminDeleteVehicle(id: string): Promise<void>
  adminSubmissions(): Promise<Submission[]>
  adminDecide(id: string, approve: boolean): Promise<void>
  adminEnquiries(): Promise<Enquiry[]>
  adminLog(): Promise<LogEntry[]>
}
