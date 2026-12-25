import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
  Wrench,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateTime, formatINR, ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../utils/format';
import type { DealerApplication, Order, Product, ServiceRequest } from '../types';

interface DashboardPageProps {
  orders: Order[];
  dealerApplications: DealerApplication[];
  services: ServiceRequest[];
  products: Product[];
}

export function DashboardPage({
  orders,
  dealerApplications,
  services,
  products,
}: DashboardPageProps) {
  const pendingOrders = orders.filter((o) =>
    ['placed', 'confirmed', 'processing', 'shipped'].includes(o.orderStatus),
  );
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'delivered');
  const pendingDealers = dealerApplications.filter((d) => d.status === 'pending');
  const pendingServices = services.filter((s) =>
    ['pending', 'assigned', 'in_progress'].includes(s.status),
  );
  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + (o.subtotal || 0), 0);

  const stats = [
    { label: 'Total Orders', value: orders.length, icon: ShoppingBag, tone: 'bg-sky-50 text-sky-600' },
    { label: 'Pending Orders', value: pendingOrders.length, icon: Clock, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Delivered Orders', value: deliveredOrders.length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Pending Dealers', value: pendingDealers.length, icon: Users, tone: 'bg-indigo-50 text-indigo-600' },
    { label: 'Open Service Jobs', value: pendingServices.length, icon: Wrench, tone: 'bg-cyan-50 text-cyan-600' },
    { label: 'Gross Order Value', value: formatINR(totalRevenue), icon: IndianRupee, tone: 'bg-slate-100 text-slate-700' },
  ];

  const recentOrders = orders.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Operations Overview</h1>
          <p className="text-sm text-slate-500">
            Real-time snapshot synchronized directly with Cloud Firestore.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-xs">
          <Package className="h-4 w-4 text-sky-600" />
          <span className="font-semibold text-slate-900">{products.length}</span> active products
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
            </div>
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-6 w-6" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Live Orders</h2>
            <p className="text-xs text-slate-500">
              New orders placed in the Android app appear here instantly without refresh.
            </p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1 text-sm font-medium text-sky-600 hover:text-sky-700"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No orders yet. Place a test order in the mobile app to see it appear live here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Order ID</th>
                  <th className="px-6 py-3 font-medium">Buyer</th>
                  <th className="px-6 py-3 font-medium">Total</th>
                  <th className="px-6 py-3 font-medium">Payment</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900">{order.userName}</p>
                      <p className="text-xs text-slate-500">{order.userRole}</p>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {formatINR(order.subtotal)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge
                        label={order.paymentStatus}
                        className={PAYMENT_STATUS_STYLES[order.paymentStatus] ?? ''}
                      />
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge
                        label={order.orderStatus}
                        className={ORDER_STATUS_STYLES[order.orderStatus] ?? ''}
                      />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">
                      {formatDateTime(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
