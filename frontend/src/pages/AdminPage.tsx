import { useState } from 'react'
import { Link } from 'react-router'
import { api, type Brand, type NewUser, type Role, type User, type VehicleSummary } from '../api'
import { VehicleForm } from '../components/editors'
import { SubmissionList } from '../components/SubmissionList'
import { Async, ConfirmButton, Dialog, Field, Form, ImageField, Message, Segmented, Tabs, useTab, useTitle } from '../components/ui'
import { formatDate } from '../lib/dates'
import { conditionLabel, formatPrice, modeLabel, roleLabel, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { useSession } from '../state/session'

const tabs = [
  { id: 'approvals', label: 'Approvals' }, { id: 'users', label: 'Users' }, { id: 'catalogue', label: 'Brands and cars' },
  { id: 'database', label: 'Database' }, { id: 'enquiries', label: 'Enquiries' }, { id: 'log', label: 'Action log' },
] as const

function useAction(reload: () => void) {
  const [error, setError] = useState<string>()
  const run = async (action: Promise<unknown>) => {
    try { await action; setError(undefined); reload() } catch (e) { setError((e as Error).message) }
  }
  return { run, notice: error && <p className="notice notice-error" role="alert">{error}</p> }
}

function Approvals() {
  const state = useAsync(() => api.adminSubmissions(), [])
  const { run, notice } = useAction(state.reload)
  return (
    <Async state={state}>
      {(list) => (
        <>
          {notice}
          <SubmissionList
            showBusiness submissions={[...list].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))}
            actions={(s) => (
              <>
                <button className="btn btn-primary" onClick={() => run(api.adminDecide(s.id, true))}>Approve</button>
                <button className="btn" onClick={() => run(api.adminDecide(s.id, false))}>Reject</button>
              </>
            )}
          />
        </>
      )}
    </Async>
  )
}

function AddUser({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState<NewUser>({ name: '', email: '', role: 'customer' })
  return (
    <Form submitLabel="Add user" onSubmit={async () => { await api.adminAddUser(form); onDone() }}>
      <Field label="Role" hint="Brand, dealership and agency accounts also get an empty business profile.">
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>{(Object.keys(roleLabel) as Role[]).map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}</select>
      </Field>
      <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
    </Form>
  )
}

const views = [{ id: 'all', label: 'All users' }, { id: 'banned', label: 'Banned' }] as const

function Users() {
  const me = useSession().user!
  const state = useAsync(() => api.adminUsers(), [])
  const { run, notice } = useAction(state.reload)
  const [view, setView] = useState<'all' | 'banned'>('all')
  const [adding, setAdding] = useState(false)
  const row = (u: User) => (
    <tr key={u.id}>
      <th scope="row">{u.name}{u.banned && <> <span className="status status-rejected">Banned</span></>}</th><td>{u.email}</td><td>{roleLabel[u.role]}</td>
      <td className="actions">
        {u.id === me.id ? 'You' : (
          <>
            <button className="btn btn-small" onClick={() => run(api.adminSetBanned(u.id, !u.banned))}>{u.banned ? 'Lift ban' : 'Ban'}</button>
            <ConfirmButton label="Delete" question={`Delete ${u.name}'s account permanently? To block access but keep the account, ban it instead.`} onConfirm={async () => { await api.adminDeleteUser(u.id); state.reload() }} />
          </>
        )}
      </td>
    </tr>
  )
  return (
    <>
      <header className="section-head"><Segmented label="Show" options={views} value={view} onChange={setView} /><button className="btn btn-primary" onClick={() => setAdding(true)}>Add user</button></header>
      {notice}
      <Async state={state}>
        {(users) => {
          const shown = users.filter((u) => view === 'all' || u.banned)
          return shown.length
            ? <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{shown.map(row)}</tbody></table></div>
            : <Message title="No banned users" />
        }}
      </Async>
      {adding && <Dialog title="Add user" onClose={() => setAdding(false)}><AddUser onDone={() => { setAdding(false); state.reload() }} /></Dialog>}
    </>
  )
}

function BrandForm({ initial, onSave }: { initial?: Brand; onSave: (input: Omit<Brand, 'id'>) => Promise<unknown> }) {
  const [form, setForm] = useState({ name: initial?.name ?? '', bio: initial?.bio ?? '', logoUrl: initial?.logoUrl, bannerUrl: initial?.bannerUrl })
  return (
    <Form submitLabel="Save brand" onSubmit={() => onSave(form)}>
      <Field label="Brand name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Brand history"><textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></Field>
      <ImageField label="Logo" value={form.logoUrl ? [form.logoUrl] : []} onChange={([logoUrl]) => setForm({ ...form, logoUrl })} />
      <ImageField label="Banner" value={form.bannerUrl ? [form.bannerUrl] : []} onChange={([bannerUrl]) => setForm({ ...form, bannerUrl })} />
    </Form>
  )
}

/** `edit` is the separate database tab; otherwise records are added and deleted. */
function Records({ edit }: { edit: boolean }) {
  const state = useAsync(async () => {
    const [brands, vehicles, home] = await Promise.all([api.searchBrands(''), api.searchVehicles('', {}), api.home()])
    return { brands, vehicles, featuredId: home.featured?.brand.id ?? '' }
  }, [])
  const { run, notice } = useAction(state.reload)
  const [form, setForm] = useState<{ brand?: Brand | 'new'; vehicle?: VehicleSummary | 'new' } | null>(null)
  const saved = () => { setForm(null); state.reload() }
  const brand = form?.brand === 'new' ? undefined : form?.brand
  const vehicle = form?.vehicle === 'new' ? undefined : form?.vehicle
  return (
    <Async state={state}>
      {({ brands, vehicles, featuredId }) => (
        <>
          {notice}
          <header className="section-head"><h2>Brands</h2>{!edit && <button className="btn btn-primary" onClick={() => setForm({ brand: 'new' })}>Add brand</button>}</header>
          {!edit && (
            <div className="narrow"><Field label="Featured brand on the homepage">
              <select value={featuredId} onChange={(e) => run(api.adminSetFeaturedBrand(e.target.value))}>{!featuredId && <option value="">None</option>}{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
            </Field></div>
          )}
          <div className="table-wrap"><table>
            <thead><tr><th>Brand</th><th>Vehicles</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{brands.map((b) => (
              <tr key={b.id}><th scope="row"><Link to={`/brands/${b.id}`}>{b.name}</Link></th><td>{vehicles.filter((v) => v.brandId === b.id).length}</td>
                <td className="actions">{edit
                  ? <button className="btn btn-small" aria-label={`Edit ${b.name}`} onClick={() => setForm({ brand: b })}>Edit</button>
                  : <ConfirmButton label="Delete" question={`Delete ${b.name} permanently?`} onConfirm={async () => { await api.adminDeleteBrand(b.id); state.reload() }} />}</td></tr>
            ))}</tbody>
          </table></div>
          <header className="section-head"><h2>Cars</h2>{!edit && <button className="btn btn-primary" onClick={() => setForm({ vehicle: 'new' })}>Add car</button>}</header>
          <div className="table-wrap"><table>
            <thead><tr><th>Vehicle</th><th>Year</th><th>Horsepower</th><th>Available</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{vehicles.map((v) => (
              <tr key={v.id}><th scope="row"><Link to={`/vehicles/${v.id}`}>{vehicleName(v)}</Link></th><td>{v.year}</td><td>{v.horsepower}</td><td>{v.quantity}</td>
                <td className="actions">{edit
                  ? <button className="btn btn-small" aria-label={`Edit ${vehicleName(v)}`} onClick={() => setForm({ vehicle: v })}>Edit</button>
                  : <ConfirmButton label="Delete" question={`Delete ${vehicleName(v)}, with every listing and enquiry for it?`} onConfirm={async () => { await api.adminDeleteVehicle(v.id); state.reload() }} />}</td></tr>
            ))}</tbody>
          </table></div>
          {form?.brand && <Dialog title={brand ? `Edit ${brand.name}` : 'Add brand'} onClose={() => setForm(null)}><BrandForm initial={brand} onSave={async (input) => { await api.adminSaveBrand(brand?.id, input); saved() }} /></Dialog>}
          {form?.vehicle && <Dialog title={vehicle ? `Edit ${vehicleName(vehicle)}` : 'Add car'} onClose={() => setForm(null)}><VehicleForm initial={vehicle} submitLabel="Save car" onSave={async (input) => { await api.adminSaveVehicle(vehicle?.id, input); saved() }} /></Dialog>}
        </>
      )}
    </Async>
  )
}

function Enquiries() {
  const state = useAsync(() => api.adminEnquiries(), [])
  return (
    <>
      <p className="lead">Every time a customer opened a WhatsApp chat about a vehicle. Outcomes are agreed privately and are not recorded.</p>
      <Async state={state}>
        {(list) => list.length ? (
          <div className="table-wrap"><table>
            <thead><tr><th>Vehicle</th><th>Customer</th><th>Seller</th><th>Type</th><th>Listed price</th><th>Rental dates</th><th>Asked on</th></tr></thead>
            <tbody>{list.map((e) => (
              <tr key={e.id}><th scope="row">{vehicleName(e.vehicle)}</th><td>{e.customerName}</td><td>{e.offer.seller.name}</td>
                <td>{modeLabel[e.offer.mode]}, {conditionLabel[e.offer.condition].toLowerCase()}</td><td>{formatPrice(e.offer.price)}{e.offer.mode === 'rent' && '/day'}</td>
                <td>{e.startDate ? `${formatDate(e.startDate)} to ${formatDate(e.returnDate!)}` : 'Not a rental'}</td><td>{formatDate(e.createdAt)}</td></tr>
            ))}</tbody>
          </table></div>
        ) : <Message title="No enquiries yet" />}
      </Async>
    </>
  )
}

function Log() {
  const state = useAsync(() => api.adminLog(), [])
  return (
    <Async state={state}>
      {(list) => list.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Action</th><th>Admin</th><th>Date</th></tr></thead>
          <tbody>{list.map((l) => <tr key={l.id}><th scope="row">{l.action}</th><td>{l.admin}</td><td>{formatDate(l.createdAt)}</td></tr>)}</tbody>
        </table></div>
      ) : <Message title="No actions recorded yet" />}
    </Async>
  )
}

export function AdminPage() {
  const tab = useTab(tabs)
  useTitle('Admin dashboard')
  return (
    <>
      <h1>Admin dashboard</h1>
      <Tabs tabs={tabs} active={tab} label="Admin sections" />
      {tab === 'approvals' && <Approvals />}
      {tab === 'users' && <Users />}
      {tab === 'catalogue' && <Records key="catalogue" edit={false} />}
      {tab === 'database' && <Records key="database" edit />}
      {tab === 'enquiries' && <Enquiries />}
      {tab === 'log' && <Log />}
    </>
  )
}
