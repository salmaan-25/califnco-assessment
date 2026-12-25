import { NavLink } from 'react-router-dom';
import {
  Droplets,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { signOutAdmin } from '../services/firebase/auth';
import type { ReactNode } from 'react';

interface AdminLayoutProps {
  children: ReactNode;
  pendingOrdersCount: number;
  pendingDealersCount: number;
  pendingServicesCount: number;
}

export function AdminLayout({
  children,
  pendingOrdersCount,
  pendingDealersCount,
  pendingServicesCount,
}: AdminLayoutProps) {
  const { user, setUser } = useAuth();

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, badge: 0 },
    { to: '/orders', label: 'Orders', icon: ShoppingBag, badge: pendingOrdersCount },
    { to: '/dealers', label: 'Dealers', icon: Users, badge: pendingDealersCount },
    { to: '/services', label: 'Service Desk', icon: Wrench, badge: pendingServicesCount },
    { to: '/catalog', label: 'Catalog', icon: Package, badge: 0 },
  ];

  const handleSignOut = async () => {
    await signOutAdmin();
    setUser(null);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
            <Droplets className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">Califnco</p>
            <p className="text-xs font-medium text-sky-600">Admin Console</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              {badge > 0 && (
                <span className="rounded-full bg-sky-600 px-2 py-0.5 text-xs font-semibold text-white">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 rounded-lg bg-slate-50 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white lg:hidden">
              <Droplets className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Firestore Live Sync Active
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto lg:hidden">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <button
            onClick={handleSignOut}
            className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 lg:flex"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
