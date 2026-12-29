import { Heart } from 'lucide-react'
import type { FavoriteKind } from '../api'
import { useSession } from '../state/session'

export function FavoriteButton({ kind, id, name }: { kind: FavoriteKind; id: string; name: string }) {
  const { user, isFavorite, toggleFavorite } = useSession()
  if (user && user.role !== 'customer') return null
  return (
    <button
      type="button" className="icon-btn favorite" aria-pressed={isFavorite(kind, id)}
      aria-label={`Save ${name} to favorites`} onClick={() => toggleFavorite(kind, id)}
    ><Heart /></button>
  )
}
