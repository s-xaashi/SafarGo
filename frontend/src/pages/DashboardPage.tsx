import { useState } from 'react'
import { Link } from 'react-router'
import { api, type OfferWithVehicle, type VehicleSummary } from '../api'
import { BusinessForm, OfferForm, VehicleForm } from '../components/editors'
import { Async, Dialog, Message, Picture, Tabs, useTab, useTitle } from '../components/ui'
import { SubmissionList } from '../components/SubmissionList'
import { listingImage } from '../components/listings'
import { conditionLabel, formatKm, formatNumber, formatPrice, roleLabel, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'

const tabs = [{ id: 'listings', label: 'Vehicles' }, { id: 'submissions', label: 'Submissions' }, { id: 'details', label: 'Business details' }] as const

export function DashboardPage() {
  const state = useAsync(() => api.business(), [])
  const tab = useTab(tabs)
  const [editing, setEditing] = useState<{ vehicle?: VehicleSummary; offer?: OfferWithVehicle } | null>(null)
  const [sent, setSent] = useState(false)
  useTitle('Business dashboard')

  return (
    <Async state={state}>
      {({ role, approval, profile, vehicles, offers, submissions }) => {
        const isBrand = role === 'brand'
        const mode = role === 'agency' ? 'rent' : 'buy'
        const close = () => setEditing(null)
        const done = () => { close(); setSent(true); state.reload() }
        const start = (item: typeof editing) => { setSent(false); setEditing(item) }
        const pending = submissions.filter((s) => s.status === 'pending').length
        if (approval !== 'approved') {
          return (
            <>
              <header className="profile-head">
                <Picture src={profile.logoUrl} alt="" fallback={profile.name[0]} className="avatar" />
                <div><h1>{profile.name}</h1><p>{roleLabel[role]} account</p></div>
              </header>
              {approval === 'pending'
                ? <Message title="Waiting for approval">An admin is checking your business. Customers cannot see it yet. You will be notified here, and then you can add your {isBrand ? 'vehicles' : 'listings'}.</Message>
                : (
                  <div className="narrow">
                    <h2>Your business was not approved</h2>
                    <p className="lead">Check that everything below is correct and complete, then send it again.</p>
                    <BusinessForm initial={profile} isBrand={isBrand} submitLabel="Send again" onSave={async (data) => { await api.submit({ kind: 'registration', data }); state.reload() }} />
                  </div>
                )}
            </>
          )
        }
        return (
          <>
            <header className="profile-head">
              <Picture src={profile.logoUrl} alt="" fallback={profile.name[0]} className="avatar" />
              <div><h1>{profile.name}</h1><p>{roleLabel[role]} dashboard</p></div>
              <Link className="btn" to={isBrand ? `/brands/${profile.id}` : `/sellers/${profile.id}`}>View public page</Link>
            </header>
            <Tabs label="Dashboard sections" active={tab} tabs={tabs.map((t) => (t.id === 'submissions' ? { ...t, count: pending } : t))} />
            {sent && <p className="notice notice-ok" role="status">Sent for approval. It goes live once an admin approves it.</p>}

            {tab === 'listings' && (
              <section>
                <header className="section-head"><h2>{isBrand ? 'Your models' : 'Your listings'}</h2><button className="btn btn-primary" onClick={() => start({})}>Add {isBrand ? 'vehicle' : 'listing'}</button></header>
                {!vehicles.length && !offers.length && <Message title="Nothing listed yet">Add your first {isBrand ? 'vehicle' : 'listing'} and send it for approval.</Message>}
                <ul className="model-list">
                  {vehicles.map((v) => (
                    <li key={v.id}>
                      <Picture src={v.images[0]} alt="" fallback="No photo yet" />
                      <div><h3><Link to={`/vehicles/${v.id}`}>{v.model}</Link></h3><p>{v.year} · {v.engine} · {formatNumber(v.horsepower)} hp</p></div>
                      <button className="btn" onClick={() => start({ vehicle: v })} aria-label={`Edit ${v.model}`}>Edit</button>
                    </li>
                  ))}
                  {offers.map((o) => (
                    <li key={o.id}>
                      <Picture src={listingImage(o)} alt="" fallback="No photo yet" />
                      <div>
                        <h3><Link to={`/vehicles/${o.vehicleId}`}>{vehicleName(o.vehicle)}</Link></h3>
                        <p>{conditionLabel[o.condition]}{o.condition === 'used' && ` · ${formatKm(o.mileageKm)}`} · Quantity {o.quantity}</p>
                        <p>{o.available && o.quantity > 0 ? 'Shown to customers' : 'Hidden from customers'}</p>
                      </div>
                      <p className="prices"><span><strong>{formatPrice(o.price)}</strong>{o.mode === 'rent' && '/day'}</span></p>
                      <button className="btn" onClick={() => start({ offer: o })} aria-label={`Edit ${vehicleName(o.vehicle)}, ${conditionLabel[o.condition]}`}>Edit</button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {tab === 'submissions' && <SubmissionList submissions={submissions} />}
            {tab === 'details' && (
              <div className="narrow">
                <p className="lead">Changes appear publicly after an admin approves them.</p>
                <BusinessForm initial={profile} isBrand={isBrand} submitLabel="Submit for approval" onSave={async (data) => { await api.submit({ kind: 'business', targetId: profile.id, data }); state.reload() }} />
              </div>
            )}

            {editing && (
              <Dialog title={`${editing.vehicle || editing.offer ? 'Edit' : 'Add'} ${isBrand ? 'vehicle' : 'listing'}`} onClose={close}>
                {isBrand
                  ? <VehicleForm brandId={profile.id} initial={editing.vehicle} submitLabel="Submit for approval" onSave={async (data) => { await api.submit({ kind: 'vehicle', targetId: editing.vehicle?.id, data }); done() }} />
                  : <OfferForm mode={mode} initial={editing.offer} onSave={async (data, newVehicle) => { await api.submit({ kind: 'offer', targetId: editing.offer?.id, data, newVehicle }); done() }} />}
              </Dialog>
            )}
          </>
        )
      }}
    </Async>
  )
}
