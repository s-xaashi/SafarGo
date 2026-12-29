import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, type BrandSort } from '../api'
import { FavoriteButton } from '../components/FavoriteButton'
import { Async, Message, Picture, Segmented, useTitle } from '../components/ui'
import { Prices } from '../components/vehicles'
import { availabilityLabel, bodyLabel, formatNumber, plural, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'

const sorts = [{ id: 'latest', label: 'Latest' }, { id: 'price', label: 'Price, low to high' }, { id: 'favorites', label: 'Most saved' }, { id: 'popularity', label: 'Popularity' }] as const

function BrandLoader({ id }: { id: string }) {
  const [sort, setSort] = useState<BrandSort>('latest')
  const state = useAsync(() => api.brand(id, sort), [id, sort])
  useTitle(state.data?.brand.name)
  return (
    <Async state={state}>
      {({ brand, vehicles }) => (
        <>
          <header className="brand-banner" style={brand.bannerUrl ? { backgroundImage: `url("${brand.bannerUrl}")` } : undefined}>
            {!brand.bannerUrl && <span className="watermark" aria-hidden="true" data-text={brand.name} />}
            <Picture src={brand.logoUrl} alt="" fallback={brand.name[0]} className="brand-mark" />
          </header>
          <div className="prose"><header className="title-row"><h1>{brand.name}</h1><FavoriteButton kind="brand" id={brand.id} name={brand.name} /></header>{brand.bio && <p>{brand.bio}</p>}</div>
          <header className="section-head">
            <div><h2>Models</h2><p className="subtitle">{plural(vehicles.length, 'model')}</p></div>
            <Segmented label="Sort by" options={sorts} value={sort} onChange={setSort} />
          </header>
          {!vehicles.length && <Message title="No vehicles yet">{brand.name} has not listed any models.</Message>}
          <ul className="model-list">
            {vehicles.map((v) => (
              <li key={v.id}>
                <Picture src={v.images[0]} alt={vehicleName(v)} fallback="No photo yet" />
                <div>
                  <h3><Link to={`/vehicles/${v.id}`}>{v.model}</Link></h3>
                  <p>{[v.year, bodyLabel[v.body], `${formatNumber(v.horsepower)} hp`, v.engine, v.transmission, v.fuel].join(' · ')}</p>
                  <p><span className="tag">{availabilityLabel(v)}</span> {v.quantity} available</p>
                </div>
                <Prices vehicle={v} />
                <FavoriteButton kind="vehicle" id={v.id} name={vehicleName(v)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Async>
  )
}

export function BrandPage() {
  const { id = '' } = useParams()
  return <BrandLoader key={id} id={id} />
}
