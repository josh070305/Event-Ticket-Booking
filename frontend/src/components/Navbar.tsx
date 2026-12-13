import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-indigo-600">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            EP
          </span>
          <span>EventPulse</span>
        </Link>

        {isAuthenticated && user ? (
          <>
            <nav className="hidden items-center gap-2 md:flex" aria-label="Main navigation">
              <NavLink to="/" end className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={linkClass}>
                My Bookings
              </NavLink>
              {user.role === 'ADMIN' && (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-800">{user.name}</p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Logout
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 md:hidden"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </>
        ) : (
          <nav className="flex items-center gap-2" aria-label="Auth navigation">
            <NavLink to="/login" className={linkClass}>
              Login
            </NavLink>
            <NavLink
              to="/register"
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              Register
            </NavLink>
          </nav>
        )}
      </div>

      {isAuthenticated && user && menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass} onClick={() => setMenuOpen(false)}>
              My Bookings
            </NavLink>
            {user.role === 'ADMIN' && (
              <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
                Admin
              </NavLink>
            )}
            <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
              <span className="text-sm text-slate-600">
                {user.name} ({user.role})
              </span>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
