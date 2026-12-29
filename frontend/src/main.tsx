import '@fontsource-variable/albert-sans'
import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Link } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import type { Role } from './api'
import { Layout } from './components/Layout'
import { Message } from './components/ui'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { BrandPage } from './pages/BrandPage'
import { DashboardPage } from './pages/DashboardPage'
import { Home } from './pages/Home'
import { NotificationsPage } from './pages/NotificationsPage'
import { SearchPage } from './pages/SearchPage'
import { SellerPage } from './pages/SellerPage'
import { SettingsPage } from './pages/SettingsPage'
import { VehiclePage } from './pages/VehiclePage'
import { SessionProvider, useSession } from './state/session'
import './styles/main.css'

/** Shows the right interface for a role. The backend must still enforce access. */
function Restricted({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, ready, withSignIn } = useSession()
  if (!ready) return <p className="loading" role="status">Loading…</p>
  if (!user) return <Message title="Sign in to see this" action={<button className="btn btn-primary" onClick={() => withSignIn()}>Sign in</button>} />
  if (roles && !roles.includes(user.role)) return <Message title="You do not have access to this" action={<Link className="btn" to="/">Go to the homepage</Link>}>Your account type cannot open this page.</Message>
  return <div className="page" key={user.id}>{children}</div>
}

const router = createBrowserRouter([
  {
    element: <SessionProvider><Layout /></SessionProvider>,
    children: [
      { index: true, element: <Home /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'vehicles/:id', element: <VehiclePage /> },
      { path: 'brands/:id', element: <BrandPage /> },
      { path: 'sellers/:id', element: <SellerPage /> },
      { path: 'account', element: <Restricted roles={['customer']}><AccountPage /></Restricted> },
      { path: 'settings', element: <Restricted><SettingsPage /></Restricted> },
      { path: 'notifications', element: <Restricted><NotificationsPage /></Restricted> },
      { path: 'dashboard', element: <Restricted roles={['brand', 'dealership', 'agency']}><DashboardPage /></Restricted> },
      { path: 'admin', element: <Restricted roles={['admin']}><AdminPage /></Restricted> },
      { path: '*', element: <Message title="Page not found" action={<Link className="btn" to="/">Go to the homepage</Link>} /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>)
