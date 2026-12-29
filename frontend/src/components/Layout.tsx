import { Bell, Building2, CarFront, CircleUserRound, Heart, House, LayoutDashboard, Menu, MessageCircle, Search, Settings, Store, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { usingSampleData, type User } from '../api'
import logo from '../assets/logo.png'
import { useSession } from '../state/session'
import { Picture } from './ui'

const homeFor = (user: User) =>
  user.role === 'customer' ? '/account' : user.role === 'admin' ? '/admin' : '/dashboard'

function Sidebar({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { user } = useSession()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])

  const links = [
    { to: '/', label: 'Home', icon: House },
    { to: '/search', label: 'Search vehicles', icon: Search },
    { to: '/search?type=brands', label: 'Brands', icon: CarFront },
    { to: '/search?type=dealerships', label: 'Dealerships and agencies', icon: Store },
    ...(user?.role === 'customer' ? [
      { to: '/account?tab=favorites', label: 'Favorites', icon: Heart },
      { to: '/account?tab=enquiries', label: 'My enquiries', icon: MessageCircle },
    ] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin dashboard', icon: LayoutDashboard }] : []),
    ...(user && !['admin', 'customer'].includes(user.role) ? [{ to: '/dashboard', label: 'Business dashboard', icon: Building2 }] : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ]
  return (
    <dialog
      ref={ref} className="sidebar" aria-label="Menu"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
    >
      <nav>
        <button className="icon-btn" onClick={onClose} aria-label="Close menu"><X /></button>
        <ul>
          {links.map(({ to, label, icon: Icon }) => (
            <li key={to}><Link to={to} onClick={onClose}><Icon /> {label}</Link></li>
          ))}
        </ul>
      </nav>
    </dialog>
  )
}

export function Layout() {
  const { user, ready, withSignIn, unread, notice, setNotice } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const isHome = useLocation().pathname === '/'

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      {usingSampleData && <aside className="sample-bar" aria-label="About this preview">Preview with sample vehicles, sellers and prices. Nothing here is a real offer.</aside>}
      <header className={`site-header ${isHome ? 'is-home' : ''}`}>
        <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-haspopup="dialog"><Menu /></button>
        <Link to="/" className="logo"><img src={logo} alt="SafarGo home" width="1040" height="201" /></Link>
        <div className="header-actions">
          {user?.role === 'customer' && (
            <>
              <NavLink className="icon-btn wide-only" to="/account?tab=favorites" aria-label="Favorites"><Heart /></NavLink>
              <NavLink className="icon-btn wide-only" to="/account?tab=enquiries" aria-label="My enquiries"><MessageCircle /></NavLink>
            </>
          )}
          {user && (
            <Link className="icon-btn" to="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
              <Bell />{unread > 0 && <span className="dot">{unread}</span>}
            </Link>
          )}
          {user ? (
            <Link className="profile-btn" to={homeFor(user)} >
              <Picture src={user.avatarUrl} alt="" fallback={user.name[0]} className="avatar" />
              <span className="profile-name">{user.name}</span><span className="sr-only">, your profile</span>
            </Link>
          ) : (
            <button className="profile-btn" disabled={!ready} onClick={() => withSignIn()}><CircleUserRound /><span className="profile-name">Sign in</span></button>
          )}
        </div>
      </header>
      <main id="main" className="sheet" tabIndex={-1}><Outlet /></main>
      <footer className="site-footer">
        <p>SafarGo introduces you to the seller. Price, payment and handover are agreed directly between you.</p>
        <nav aria-label="Footer">
          <Link to="/search">Vehicles</Link><Link to="/search?type=brands">Brands</Link><Link to="/search?type=dealerships">Dealerships and agencies</Link>
        </nav>
      </footer>
      {notice && <div className="toast" role="alert"><p>{notice}</p><button className="icon-btn" onClick={() => setNotice(undefined)} aria-label="Dismiss"><X /></button></div>}
      {menuOpen && <Sidebar onClose={() => setMenuOpen(false)} />}
      <ScrollRestoration />
    </>
  )
}
