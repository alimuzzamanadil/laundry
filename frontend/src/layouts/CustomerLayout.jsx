import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export const CustomerLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link to="/" className="font-bold tracking-wide text-primary-700">FOLDDASH</Link>
            <p className="mt-1">Laundry care, made simple.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/services" className="transition hover:text-primary-700">Services</Link>
            <Link to="/login" className="transition hover:text-primary-700">Your account</Link>
            <span>© {new Date().getFullYear()} FoldDash</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
