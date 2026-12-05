import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from './Button';
import { NotificationBell } from './NotificationBell';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center space-x-2 font-bold text-xl text-primary-600">
          <span>🧺</span>
          <span>FoldDash</span>
        </Link>

        <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 lg:flex xl:gap-6">
          <Link to="/services" className="hover:text-primary-600 transition">Services</Link>
          {user ? (
            <>
              {user.role === 'CUSTOMER' && (
                <>
                  <Link to="/orders" className="hover:text-primary-600 transition">My Orders</Link>
                  <Link to="/orders/new" className="hover:text-primary-600 transition">Book Pickup</Link>
                </>
              )}
              {user.role === 'SHOP_OWNER' && (
                <Link to="/shop-dashboard" className="text-primary-600 font-semibold hover:underline">
                  Shop Dashboard
                </Link>
              )}
              {user.role === 'CUSTOMER' && (
                <Link to="/shops/register" className="hover:text-primary-600 transition">Register Shop</Link>
              )}
              {user.role === 'STAFF' && (
                <Link to="/delivery" className="hover:text-primary-600 transition">Delivery Tasks</Link>
              )}
              {user.role === 'BRANCH_MANAGER' && (
                <Link to="/branch" className="text-primary-600 font-semibold hover:underline">
                  Branch Hub
                </Link>
              )}
              {user.role === 'ADMIN' && (
                <Link to="/admin" className="text-primary-600 font-semibold hover:underline">
                  Admin Panel
                </Link>
              )}
              <div className="flex items-center pl-4 border-l border-slate-200 space-x-3">
                <NotificationBell />
                <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 xl:inline-flex">
                  {user.name} ({user.role})
                </span>
                <Button variant="secondary" size="sm" onClick={handleLogout}>
                  Sign Out
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center space-x-3">
              <Link to="/login">
                <Button variant="outline" size="sm">Sign In</Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">Get Started</Button>
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 lg:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
      {menuOpen && (
        <nav id="mobile-navigation" className="border-t border-slate-100 bg-white px-4 py-3 shadow-lg shadow-slate-900/5 lg:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            <Link to="/services" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">Services</Link>
            {user ? (
              <>
                {user.role === 'CUSTOMER' && (
                  <>
                    <Link to="/orders" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">My Orders</Link>
                    <Link to="/orders/new" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">Book Pickup</Link>
                  </>
                )}
                {user.role === 'SHOP_OWNER' && (
                  <Link to="/shop-dashboard" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-primary-700 hover:bg-slate-50">Shop Dashboard</Link>
                )}
                {user.role === 'CUSTOMER' && (
                  <Link to="/shops/register" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">Register Shop</Link>
                )}
                {user.role === 'STAFF' && (
                  <Link to="/delivery" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">Delivery Tasks</Link>
                )}
                {user.role === 'BRANCH_MANAGER' && (
                  <Link to="/branch" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-primary-700 hover:bg-slate-50">Branch Hub</Link>
                )}
                {user.role === 'ADMIN' && <Link to="/admin" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-primary-700 hover:bg-slate-50">Admin Panel</Link>}
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-3 pt-3">
                  <span className="truncate pr-3 text-xs font-medium text-slate-500">{user.name}</span>
                  <Button variant="outline" size="sm" onClick={handleLogout}>Sign Out</Button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 px-2 pt-3">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Sign In</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary-600 px-3 text-sm font-semibold text-white hover:bg-primary-700">Get Started</Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
