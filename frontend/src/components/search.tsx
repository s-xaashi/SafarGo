import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, type Filters, type SearchType } from '../api'
import { bodyLabel } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { Field, Segmented } from './ui'

const NUMERIC = ['minPrice', 'maxPrice', 'minHp'] as const
const TEXT = ['condition', 'brand', 'model', 'body', 'location', 'availability', 'sort'] as const

export function filtersFromParams(params: URLSearchParams): Filters {
  const filters: Record<string, string | number> = {}
  for (const key of TEXT) { const v = params.get(key); if (v) filters[key] = v }
  for (const key of NUMERIC) { const v = params.get(key); if (v && Number(v) >= 0) filters[key] = Number(v) }
  return filters as Filters
}

export function searchParams(type: SearchType, query: string, filters: Filters) {
  const params = new URLSearchParams({ type })
  if (query.trim()) params.set('q', query.trim())
  // Only the location filter means anything for dealerships, and none do for brands.
  const applied = type === 'cars' ? filters : type === 'dealerships' ? { location: filters.location } : {}
  for (const [key, value] of Object.entries(applied)) if (value !== undefined && value !== '') params.set(key, String(value))
  return params
}

export function FilterFields({ type, value, onChange }: { type: SearchType; value: Filters; onChange: (filters: Filters) => void }) {
  const { data, error, reload } = useAsync(() => api.filterOptions(), [])
  const set = (patch: Filters) => onChange({ ...value, ...patch })
  const text = (key: (typeof TEXT)[number], reset?: Filters) => ({
    value: value[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => set({ [key]: e.target.value || undefined, ...reset }),
  })
  const number = (key: (typeof NUMERIC)[number]) => ({
    type: 'number', min: 0, inputMode: 'numeric' as const, placeholder: 'Any',
    value: value[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [key]: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) }),
  })
  const location = (
    <Field label="Location">
      <select {...text('location')}><option value="">Anywhere</option>{data?.locations.map((l) => <option key={l}>{l}</option>)}</select>
    </Field>
  )
  const failed = error && (
    <p className="notice notice-error" role="alert">Brands and locations could not be loaded. <button type="button" className="link-btn" onClick={reload}>Try again</button></p>
  )
  if (type === 'dealerships') return <div className="filter-fields">{failed}{location}</div>

  const perDay = value.availability === 'rent' ? ' per day' : ''
  const models = data?.brands.find((b) => b.id === value.brand)?.models ?? []
  return (
    <div className="filter-fields">
      {failed}
      <Field label="Sort by">
        <select {...text('sort')}><option value="">Most relevant</option><option value="price">Price, low to high</option></select>
      </Field>
      <Field label="Availability">
        <select {...text('availability', { minPrice: undefined, maxPrice: undefined })}>
          <option value="">Any</option><option value="buy">To buy</option><option value="rent">To rent</option><option value="both">Both</option>
        </select>
      </Field>
      <Field label="Condition">
        <select {...text('condition')}><option value="">New or used</option><option value="new">New</option><option value="used">Used</option></select>
      </Field>
      <Field label={`Lowest price${perDay}`}><input {...number('minPrice')} /></Field>
      <Field label={`Highest price${perDay}`}><input {...number('maxPrice')} /></Field>
      <Field label="Brand">
        <select {...text('brand', { model: undefined })}><option value="">Any brand</option>{data?.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
      </Field>
      <Field label="Model" hint={value.brand ? undefined : 'Choose a brand first.'}>
        <select {...text('model')} disabled={!value.brand}><option value="">Any model</option>{models.map((m) => <option key={m}>{m}</option>)}</select>
      </Field>
      <Field label="Vehicle type">
        <select {...text('body')}><option value="">Any type</option>{data?.bodies.map((b) => <option key={b} value={b}>{bodyLabel[b]}</option>)}</select>
      </Field>
      <Field label="Horsepower from"><input {...number('minHp')} /></Field>
      {location}
    </div>
  )
}

const categories = [{ id: 'cars', label: 'Cars' }, { id: 'brands', label: 'Brands' }, { id: 'dealerships', label: 'Dealerships' }] as const
const prompts: Record<SearchType, [label: string, placeholder: string]> = {
  cars: ['Find a car', 'Model, brand or type'],
  brands: ['Find a brand', 'Brand name'],
  dealerships: ['Find a dealership or rental agency', 'Business name or street'],
}

/** Category, query and filters are drafts here; `onSearch` receives all three. */
export function SearchBar({ type: initialType = 'cars', query: initialQuery = '', filters: initialFilters = {}, onSearch }: {
  type?: SearchType; query?: string; filters?: Filters; onSearch: (type: SearchType, query: string, filters: Filters) => void
}) {
  const [type, setType] = useState(initialType)
  const [query, setQuery] = useState(initialQuery)
  const [filters, setFilters] = useState(initialFilters)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLFormElement>(null)
  const count = [...searchParams(type, '', { ...filters, sort: undefined })].length - 1
  const [label, placeholder] = prompts[type]

  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', escape) }
  }, [open])

  return (
    <form ref={box} className="search-bar" role="search" onSubmit={(e) => { e.preventDefault(); setOpen(false); onSearch(type, query, filters) }}>
      <Segmented label="What to search for" options={categories} value={type} onChange={(t) => { setType(t); setQuery(''); setOpen(false) }} />
      <div className="search-row">
        <div className="search-box">
          <Field label={label}><input type="search" value={query} placeholder={placeholder} onChange={(e) => setQuery(e.target.value)} /></Field>
          {type !== 'brands' && (
            <button type="button" className="filter-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
              <SlidersHorizontal /> <span>Filters</span>{count > 0 && <span className="count">{count}</span>}<ChevronDown />
            </button>
          )}
        </div>
        <button className="btn btn-primary search-submit"><Search /> Search</button>
      </div>
      {open && (
        <div className="filter-panel">
          <FilterFields type={type} value={filters} onChange={setFilters} />
          <div className="row">
            <button className="btn btn-primary">Show results</button>
            <button type="button" className="btn" onClick={() => setFilters({})}>Reset filters</button>
          </div>
        </div>
      )}
    </form>
  )
}
