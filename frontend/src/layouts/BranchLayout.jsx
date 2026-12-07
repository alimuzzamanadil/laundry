import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { NotificationBell } from '../components/NotificationBell';

export const BranchLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navLinks = [
    { label: 'Branch Details', path: '/branch/details' },
    { label: 'Pickup Operations', path: '/branch' },
    { label: 'Shop Logistics', path: '/branch/shops' },
    { label: 'Deliveries & Cash', path: '/branch/deliveries' },
    { label: 'Delivery Staff', path: '/branch/staff' },
    { label: 'Customer Portal', path: '/' },
  ];

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center space-x-2">
            <span>🏢</span>
            <span>Branch Hub</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Branch Logistics Control</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-white">{user?.name}</p>
            <p className="text-xs text-slate-400">Branch Manager</p>
          </div>
          <Button variant="outline" size="sm" onClick={logout} className="text-white border-slate-700 hover:bg-slate-800">
            Exit
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-8 h-14 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Branch Manager Workspace
          </span>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <span className="text-xs font-medium text-slate-600">{user?.name}</span>
          </div>
        </header>
        <main className="flex-1 p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
