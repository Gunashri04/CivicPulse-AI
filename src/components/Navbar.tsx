'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Menu,
  X,
  Bell,
  FilePlus2,
  Search,
  Briefcase,
  BarChart3,
  Home,
  LogOut,
  UserCheck,
} from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'citizen' | 'officer' | 'admin';
  department_code?: string | null;
}

interface NotificationItem {
  id: string;
  reference_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadSession = async () => {
    try {
      const [meRes, nRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/notifications'),
      ]);
      if (meRes.ok) {
        const data = await meRes.json();
        setUser(data.user || null);
      }
      if (nRes.ok) {
        const nData = await nRes.json();
        setNotifications(nData.notifications || []);
      }
    } catch {
      // ignore initial load error
    }
  };

  useEffect(() => {
    loadSession();
  }, [pathname]);

  const switchDemoRole = async (demoRole: 'citizen' | 'officer' | 'admin') => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demoRole }),
    });
    if (res.ok) {
      await loadSession();
      if (demoRole === 'citizen') router.push('/citizen');
      if (demoRole === 'officer') router.push('/officer');
      if (demoRole === 'admin') router.push('/admin');
      setMobileOpen(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
    setMobileOpen(false);
  };

  const markAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navLinks = [
    { href: '/', label: 'Overview', icon: Home },
    { href: '/citizen', label: 'Citizen Portal', icon: FilePlus2 },
    { href: '/track', label: 'Track Petition', icon: Search },
    { href: '/officer', label: 'Officer Workbench', icon: Briefcase },
    { href: '/admin', label: 'Admin & GIS', icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              CivicPulse AI
            </div>
            <div className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Grievance Triage Engine
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Live Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.reference_id ? `/track/${n.reference_id}` : '/track'}
                        onClick={() => setNotifOpen(false)}
                        className={`block rounded-lg p-2.5 text-xs transition ${
                          n.is_read
                            ? 'bg-slate-50 text-slate-600'
                            : 'bg-indigo-50/70 text-slate-900 border border-indigo-100'
                        }`}
                      >
                        <div className="font-semibold">{n.title}</div>
                        <div className="mt-0.5 text-slate-500 line-clamp-2">{n.message}</div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Role Switcher / User Pill (Desktop) */}
          <div className="hidden md:flex items-center gap-1.5">
            {user ? (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span className="font-semibold text-slate-800">{user.name}</span>
                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                  {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="ml-1 text-slate-400 hover:text-rose-600"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => switchDemoRole('citizen')}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Demo Citizen
                </button>
                <button
                  onClick={() => switchDemoRole('officer')}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Demo Officer
                </button>
                <button
                  onClick={() => switchDemoRole('admin')}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Demo Admin
                </button>
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">{user.name}</div>
                  <div className="text-slate-500 uppercase">{user.role}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => switchDemoRole('citizen')}
                  className="rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700"
                >
                  Citizen
                </button>
                <button
                  onClick={() => switchDemoRole('officer')}
                  className="rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700"
                >
                  Officer
                </button>
                <button
                  onClick={() => switchDemoRole('admin')}
                  className="rounded-lg bg-indigo-600 py-2 text-xs font-medium text-white"
                >
                  Admin
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
