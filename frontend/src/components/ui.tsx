import { X } from 'lucide-react'
import {
  useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactElement, type ReactNode, cloneElement,
} from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError } from '../api'
import type { AsyncState } from '../lib/useAsync'
import { readImage } from '../lib/images'
import { useSession } from '../state/session'

/** Popup built on the native dialog: focus trap, Escape and backdrop included. */
export function Dialog({ title, onClose, className = '', children }: {
  title: string; onClose: () => void; className?: string; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref} className={`dialog ${className}`} aria-labelledby={titleId}
      // Cancelling a file picker or an inner dialog also reaches this handler.
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

/** A label, its control and any error, wired together for assistive tech. */
export function Field({ label, error, hint, children }: {
  label: string; error?: string; hint?: string; children: ReactElement<InputHTMLAttributes<HTMLElement>>
}) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={error ? 'field-error' : 'field-hint'}>{note}</p>}
    </div>
  )
}

export function ImageField({ label, value, onChange, multiple = false }: {
  label: string; value: string[]; onChange: (images: string[]) => void; multiple?: boolean
}) {
  const [error, setError] = useState<string>()
  return (
    <div className="image-field">
      <Field label={label} error={error} hint="PNG, JPEG or WebP.">
        <input
          type="file" accept="image/png,image/jpeg,image/webp" multiple={multiple}
          onChange={async (e) => {
            const input = e.target as HTMLInputElement
            const files = [...(input.files ?? [])]
            try {
              const images = await Promise.all(files.map(readImage))
              setError(undefined)
              if (images.length) onChange(multiple ? [...value, ...images] : images)
            } catch (err) {
              setError((err as Error).message)
            }
            input.value = ''
          }}
        />
      </Field>
      {value.length > 0 && (
        <ul className="thumbs">
          {value.map((src, i) => (
            <li key={src}>
              <img src={src} alt={`Attached image ${i + 1}`} />
              <button type="button" onClick={() => onChange(value.filter((x) => x !== src))} aria-label={`Remove image ${i + 1}`}><X /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Handles submitting, the busy state, and the error or success message. */
export function Form({ onSubmit, submitLabel, success, children, className = '' }: {
  onSubmit: () => Promise<unknown>; submitLabel: string; success?: string; children: ReactNode; className?: string
}) {
  const [state, setState] = useState<{ busy?: boolean; error?: string; done?: boolean }>({})
  const { askToSignIn } = useSession()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setState({ busy: true })
    try {
      await onSubmit()
      setState({ done: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'unauthenticated') {
        setState({ error: 'Your session has ended. Sign in, then send this again.' })
        askToSignIn(undefined, 'Your session has ended. What you typed is still here.')
      } else setState({ error: (err as Error).message })
    }
  }
  return (
    <form className={`form ${className}`} onSubmit={submit} onChange={() => (state.done || state.error) && setState({})}>
      {children}
      {state.error && <p className="notice notice-error" role="alert">{state.error}</p>}
      {state.done && success && <p className="notice notice-ok" role="status">{success}</p>}
      <button className="btn btn-primary" disabled={state.busy}>{submitLabel}</button>
    </form>
  )
}

export function Message({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="message">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

/** Shows the loading, failed, unauthorised or loaded state of a request. */
export function Async<T>({ state, children }: { state: AsyncState<T>; children: (data: T) => ReactNode }) {
  const { askToSignIn } = useSession()
  const { data, error, reload } = state
  if (error) {
    const code = error instanceof ApiError ? error.code : 'network'
    if (code === 'unauthenticated') {
      return <Message title="Sign in to see this" action={<button className="btn btn-primary" onClick={() => askToSignIn(reload)}>Sign in</button>} />
    }
    if (code === 'forbidden') return <Message title="You do not have access to this">{error.message}</Message>
    if (code === 'not_found') return <Message title="Not found" action={<Link className="btn" to="/search">Browse vehicles</Link>}>{error.message}</Message>
    return <Message title="This could not be loaded" action={<button className="btn" onClick={reload}>Try again</button>}>{error.message}</Message>
  }
  if (data === undefined) return <p className="loading" role="status">Loading…</p>
  return <>{children(data)}</>
}

/** Tabs kept in the address bar, so a tab can be linked to and Back works. */
export function useTab<T extends string>(tabs: readonly { id: T; label: string }[]) {
  const [params] = useSearchParams()
  return tabs.find((t) => t.id === params.get('tab'))?.id ?? tabs[0].id
}

export function Tabs<T extends string>({ tabs, active, label }: {
  tabs: readonly { id: T; label: string; count?: number }[]; active: T; label: string
}) {
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map((t) => (
        <Link key={t.id} to={`?tab=${t.id}`} aria-current={t.id === active ? 'page' : undefined} preventScrollReset>
          {t.label}{t.count ? <span className="count">{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  )
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: readonly { id: T; label: string; disabled?: boolean }[]; value: T; onChange: (value: T) => void; label: string
}) {
  const name = useId()
  return (
    <fieldset className="segmented">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={o.id === value} disabled={o.disabled} onChange={() => onChange(o.id)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function Status({ value }: { value: 'pending' | 'approved' | 'rejected' }) {
  const label = { pending: 'Pending approval', approved: 'Approved', rejected: 'Rejected' }[value]
  return <span className={`status status-${value}`}>{label}</span>
}

/** Image with a text fallback for records that have no picture, or a broken one. */
export function Picture({ src, alt, fallback, className = '' }: { src?: string; alt: string; fallback: string; className?: string }) {
  const [broken, setBroken] = useState<string>()
  if (!src || broken === src) return <span className={`picture-fallback ${className}`} aria-hidden={alt === '' || undefined}>{fallback}</span>
  return <img className={className} src={src} alt={alt} onError={() => setBroken(src)} />
}

export function ConfirmButton({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-small btn-danger" onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <Dialog title={label} onClose={() => setOpen(false)}>
          <Form submitLabel={label} onSubmit={async () => { await onConfirm(); setOpen(false) }}><p>{question}</p></Form>
        </Dialog>
      )}
    </>
  )
}

export function useTitle(title?: string) {
  useEffect(() => { document.title = title ? `${title} | SafarGo` : 'SafarGo' }, [title])
}
