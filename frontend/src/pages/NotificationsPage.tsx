import { useEffect } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { Async, Message, useTitle } from '../components/ui'
import { formatDate } from '../lib/dates'
import { useAsync } from '../lib/useAsync'
import { useSession } from '../state/session'

export function NotificationsPage() {
  const { refreshUnread } = useSession()
  const state = useAsync(() => api.notifications(), [])
  const loaded = !!state.data
  useTitle('Notifications')
  useEffect(() => { if (loaded) api.markNotificationsRead().then(refreshUnread, () => undefined) }, [loaded, refreshUnread])
  return (
    <div className="narrow">
      <h1>Notifications</h1>
      <Async state={state}>
        {(list) => list.length ? (
          <ul className="notification-list">
            {list.map((n) => (
              <li key={n.id} className={n.read ? '' : 'unread'}>
                <h2>{n.link ? <Link to={n.link}>{n.title}</Link> : n.title}{!n.read && <span className="tag">New</span>}</h2>
                <p>{n.body}</p><time dateTime={n.createdAt}>{formatDate(n.createdAt)}</time>
              </li>
            ))}
          </ul>
        ) : <Message title="No notifications">Changes to your listings, rentals and saved vehicles will be shown here.</Message>}
      </Async>
    </div>
  )
}
