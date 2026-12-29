import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { searchParams, SearchBar } from '../components/search'
import { Async, useTitle } from '../components/ui'
import { Carousel } from '../components/vehicles'
import { useAsync } from '../lib/useAsync'

export function Home() {
  useTitle()
  const navigate = useNavigate()
  const state = useAsync(() => api.home(), [])
  return (
    <>
      <h1 className="sr-only">SafarGo car marketplace</h1>
      <SearchBar onSearch={(type, query, filters) => navigate(`/search?${searchParams(type, query, filters)}`)} />
      <Async state={state}>
        {({ newest, featured, popular }) => (
          <>
            <Carousel title="New additions" subtitle="Latest listings first" vehicles={newest} action={<Link className="see-all" to="/search">See all</Link>} />
            {featured && (
              <Carousel
                title={<>Featured brand: {featured.brand.name}</>} vehicles={featured.vehicles}
                action={<Link className="see-all" to={`/brands/${featured.brand.id}`}>See brand</Link>}
              />
            )}
            <Carousel title="Popular vehicles" subtitle="Most viewed on SafarGo" vehicles={popular} variant="large" />
          </>
        )}
      </Async>
    </>
  )
}
