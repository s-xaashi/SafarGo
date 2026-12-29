import { useState } from 'react'
import { api, type BodyType, type BusinessInput, type NewVehicleInput, type OfferInput, type VehicleInput } from '../api'
import { bodyLabel } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { Async, Field, Form, ImageField } from './ui'

type Change = React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>

type Specs = Omit<NewVehicleInput, 'images'>
const emptyVehicle = { brandId: '', model: '', year: new Date().getFullYear(), body: 'sedan', transmission: '', fuel: '', engine: '', horsepower: 100, background: '' } satisfies Specs
const OTHER = 'other'

function VehicleFields<T extends Specs>({ form, setForm, chooseBrand, allowNewBrand }: {
  form: T; setForm: (form: T) => void; chooseBrand: boolean; allowNewBrand?: boolean
}) {
  const options = useAsync(() => api.filterOptions(), [])
  const bind = (key: 'model' | 'transmission' | 'fuel' | 'engine') => ({
    required: true, value: form[key], onChange: (e: Change) => setForm({ ...form, [key]: e.target.value }),
  })
  const number = (key: 'year' | 'horsepower') => ({
    required: true, type: 'number', value: form[key] || '', onChange: (e: Change) => setForm({ ...form, [key]: Number(e.target.value) }),
  })
  const newBrand = form.brandName !== undefined
  return (
    <>
      {chooseBrand && (
        <Field label="Brand" error={options.error && 'Brands could not be loaded. Close this and try again.'}>
          <select
            required value={newBrand ? OTHER : form.brandId}
            onChange={(e) => setForm({ ...form, ...(e.target.value === OTHER ? { brandId: '', brandName: '' } : { brandId: e.target.value, brandName: undefined }) })}
          >
            <option value="">Choose a brand</option>
            {options.data?.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            {allowNewBrand && <option value={OTHER}>Another brand</option>}
          </select>
        </Field>
      )}
      {newBrand && <Field label="Brand name"><input required value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} /></Field>}
      <div className="field-row">
        <Field label="Model"><input {...bind('model')} /></Field>
        <Field label="Year"><input min={1900} max={2100} {...number('year')} /></Field>
        <Field label="Vehicle type">
          <select value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value as BodyType })}>
            {(Object.keys(bodyLabel) as BodyType[]).map((b) => <option key={b} value={b}>{bodyLabel[b]}</option>)}
          </select>
        </Field>
        <Field label="Horsepower"><input min={1} {...number('horsepower')} /></Field>
        <Field label="Transmission"><input {...bind('transmission')} /></Field>
        <Field label="Fuel"><input {...bind('fuel')} /></Field>
      </div>
      <Field label="Engine"><input {...bind('engine')} /></Field>
    </>
  )
}

/** Shared by brand accounts (submits for approval) and admins (saves directly). */
export function VehicleForm({ initial, brandId, submitLabel, onSave }: {
  initial?: VehicleInput; brandId?: string; submitLabel: string; onSave: (input: VehicleInput) => Promise<unknown>
}) {
  const [form, setForm] = useState<VehicleInput>(() => {
    if (!initial) return { ...emptyVehicle, brandId: brandId ?? '', images: [] }
    // Keep only the editable fields of the record that was passed in.
    const { brandId: brand, model, year, body, transmission, fuel, engine, horsepower, background, images } = initial
    return { brandId: brand, model, year, body, transmission, fuel, engine, horsepower, background, images }
  })
  return (
    <Form submitLabel={submitLabel} onSubmit={() => onSave(form)}>
      <VehicleFields form={form} setForm={setForm} chooseBrand={!brandId} />
      <Field label="Background" hint="A short history of the model.">
        <textarea rows={3} required={!initial || !!initial.background} value={form.background} onChange={(e) => setForm({ ...form, background: e.target.value })} />
      </Field>
      <ImageField label="Photos" multiple value={form.images} onChange={(images) => setForm({ ...form, images })} />
    </Form>
  )
}

export function OfferForm({ initial, mode, onSave }: {
  initial?: OfferInput; mode: OfferInput['mode']; onSave: (input: OfferInput, newVehicle?: NewVehicleInput) => Promise<unknown>
}) {
  const catalogue = useAsync(() => api.searchVehicles('', {}), [])
  const [form, setForm] = useState<OfferInput>(() => {
    if (!initial) return { vehicleId: '', mode, condition: 'used', price: 0, mileageKm: 0, quantity: 1, available: true, images: [], description: '' }
    const { vehicleId, condition, price, mileageKm, quantity, available, images, description } = initial
    return { vehicleId, mode, condition, price, mileageKm, quantity, available, images, description }
  })
  const [specs, setSpecs] = useState<Specs>(emptyVehicle)
  const isNew = form.vehicleId === OTHER
  const number = (key: 'price' | 'mileageKm' | 'quantity', min: number) => ({
    required: true, type: 'number', min, value: form[key] === 0 && key !== 'quantity' ? '' : form[key],
    onChange: (e: Change) => setForm({ ...form, [key]: Number(e.target.value) }),
  })
  const save = async () => {
    const offer = { ...form, description: form.description.trim(), mileageKm: form.condition === 'new' ? 0 : form.mileageKm }
    if (!isNew) return onSave(offer)
    if (!form.images.length) throw new Error('Add at least one photo, because this car has no pictures on SafarGo yet.')
    return onSave({ ...offer, vehicleId: '' }, { ...specs, images: form.images })
  }
  return (
    <Async state={catalogue}>
      {(vehicles) => (
        <Form submitLabel="Submit for approval" onSubmit={save}>
          <Field label="Vehicle" hint={isNew ? 'Fill in its details below. An admin checks them before it goes live.' : undefined}>
            <select required disabled={!!initial} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              <option value="">Choose a vehicle</option>
              {!initial && <option value={OTHER}>My car isn't on the list</option>}
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.brand.name} {v.model} {v.year}</option>)}
            </select>
          </Field>
          {isNew && <VehicleFields form={specs} setForm={setSpecs} chooseBrand allowNewBrand />}
          <div className="field-row">
            <Field label="Condition">
              <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as OfferInput['condition'] })}><option value="new">New</option><option value="used">Used</option></select>
            </Field>
            <Field label={mode === 'rent' ? 'Price per day' : 'Price'}><input {...number('price', 1)} /></Field>
            <Field label="Quantity"><input {...number('quantity', 0)} /></Field>
            {form.condition === 'used' && <Field label="Mileage (km)"><input {...number('mileageKm', 1)} /></Field>}
          </div>
          <ImageField label="Your photos" multiple value={form.images} onChange={(images) => setForm({ ...form, images })} />
          <Field label="Description (optional)" hint="Colour, service history, damage, extras or rental terms.">
            <textarea rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <label className="check"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} /> Available now</label>
        </Form>
      )}
    </Async>
  )
}

export function WhatsappField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Field label="WhatsApp number" hint="Include the country code. Customers reach you here.">
      <input type="tel" required pattern="\+[0-9][0-9 ]{7,18}" title="Start with + and the country code" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

export function BusinessForm({ initial, isBrand, submitLabel, onSave }: {
  initial: BusinessInput; isBrand: boolean; submitLabel: string; onSave: (input: BusinessInput) => Promise<unknown>
}) {
  const [form, setForm] = useState<BusinessInput>(() => {
    const { name, logoUrl, about, address, area, phone, whatsapp } = initial
    return isBrand ? { name, logoUrl, about } : { name, logoUrl, about, address, area, phone, whatsapp }
  })
  const bind = (key: 'name' | 'about' | 'address' | 'area' | 'phone' | 'whatsapp') => ({
    required: true, value: form[key] ?? '', onChange: (e: Change) => setForm({ ...form, [key]: e.target.value }),
  })
  return (
    <Form submitLabel={submitLabel} success="Sent for approval." onSubmit={() => onSave(form)}>
      <ImageField label="Logo" value={form.logoUrl ? [form.logoUrl] : []} onChange={([img]) => setForm({ ...form, logoUrl: img })} />
      <Field label={isBrand ? 'Brand name' : 'Business name'}><input {...bind('name')} /></Field>
      <Field label={isBrand ? 'Brand history' : 'About'}><textarea rows={3} {...bind('about')} /></Field>
      {!isBrand && (
        <>
          <div className="field-row">
            <Field label="Address"><input {...bind('address')} /></Field>
            <Field label="City or area"><input {...bind('area')} /></Field>
          </div>
          <div className="field-row">
            <Field label="Phone"><input type="tel" {...bind('phone')} /></Field>
            <WhatsappField value={form.whatsapp ?? ''} onChange={(whatsapp) => setForm({ ...form, whatsapp })} />
          </div>
        </>
      )}
    </Form>
  )
}
