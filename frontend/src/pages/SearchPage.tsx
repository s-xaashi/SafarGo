import { useSearchParams } from 'react-router'
import { api, type SearchType } from '../api'
import { FilterFields, filtersFromParams, SearchBar, searchParams } from '../components/search'
import { BrandGrid, SellerList } from '../components/sellers'
import { Async, Message, useTitle } from '../components/ui'
import { VehicleGrid } from '../components/vehicles'
import { plural } from '../lib/format'
import { useAsync } from '../lib/useAsync'

const titles: Record<SearchType, string> = { cars: 'Vehicles', brands: 'Brands', dealerships: 'Dealerships and rental agencies' }

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const type = (['cars', 'brands', 'dealerships'] as const).find((t) => t === params.get('type')) ?? 'cars'
  const query = params.get('q') ?? ''
  const filters = filtersFromParams(params)
  useTitle(titles[type])

  const state = useAsync(async () => {
    if (type === 'brands') return { type, items: await api.searchBrands(query) } as const
    if (type === 'dealerships') return { type, items: await api.searchSellers(query, filters.location) } as const
    return { type, items: await api.searchVehicles(query, filters) } as const
  }, [params.toString()])

  return (
    <>
      <SearchBar key={params.toString()} type={type} query={query} filters={filters} onSearch={(t, q, f) => setParams(searchParams(t, q, f))} />
      <div className={type === 'brands' ? '' : 'results-layout'}>
        {type !== 'brands' && (
          <aside className="results-filters" aria-label="Filters">
            <header><h2>Filter by</h2><button className="link-btn" onClick={() => setParams(searchParams(type, query, {}))}>Reset all</button></header>
            <FilterFields type={type} value={filters} onChange={(f) => setParams(searchParams(type, query, f), { replace: true, preventScrollReset: true })} />
          </aside>
        )}
        <section aria-busy={state.loading}>
          <Async state={state}>
            {({ type: shown, items }) => (
              <>
                <header className="section-head">
                  <div>
                    <h1>{titles[shown]}</h1>
                    <p className="subtitle" role="status">{state.loading ? 'Loading…' : plural(items.length, 'result')}{query && ` for “${query}”`}</p>
                  </div>
                </header>
                {!items.length ? (
                  <Message title="Nothing matches" action={<button className="btn" onClick={() => setParams({ type })}>Clear search and filters</button>}>
                    Try a shorter search, or remove a filter.
                  </Message>
                ) : shown === 'cars' ? <><h2 className="sr-only">Results</h2><VehicleGrid vehicles={items} /></>
                  : shown === 'brands' ? <BrandGrid brands={items} />
                  : <><h2 className="sr-only">Results</h2><SellerList sellers={items} /></>}
              </>
            )}
          </Async>
        </section>
      </div>
    </>
  )
}
