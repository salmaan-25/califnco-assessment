import { useState } from 'react';
import { ExternalLink, MapPin, Search, X } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { updateOrderStatus } from '../services/firebase/firestore';
import {
  formatDateTime,
  formatINR,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from '../utils/format';
import type { Order, OrderStatus } from '../types';

const STATUS_OPTIONS: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrdersPage({ orders }: { orders: Order[] }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'Customer' | 'Dealer'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = orders.filter((o) => {
    const matchesRole = roleFilter === 'all' || o.userRole === roleFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      o.orderNumber.toLowerCase().includes(term) ||
      o.id.toLowerCase().includes(term) ||
      o.userName.toLowerCase().includes(term);
    return matchesRole && matchesSearch;
  });

  const activeOrder = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) ?? selectedOrder
    : null;

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setActionError(null);
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order, nextStatus);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders Management</h1>
          <p className="text-sm text-slate-500">
            Live Firestore stream — customer &amp; dealer orders appear automatically without refreshing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID or buyer..."
              className="w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | 'Customer' | 'Dealer')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500"
          >
            <option value="all">All Roles</option>
            <option value="Customer">Customer</option>
            <option value="Dealer">Dealer (Bulk)</option>
          </select>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No matching orders found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Order Number</th>
                  <th className="px-5 py-3.5 font-medium">Firestore ID</th>
                  <th className="px-5 py-3.5 font-medium">Buyer</th>
                  <th className="px-5 py-3.5 font-medium">Items</th>
                  <th className="px-5 py-3.5 font-medium">Total</th>
                  <th className="px-5 py-3.5 font-medium">Payment</th>
                  <th className="px-5 py-3.5 font-medium">Order Status</th>
                  <th className="px-5 py-3.5 font-medium">Date</th>
                  <th className="px-5 py-3.5 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500">
                      {order.id}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{order.userName}</p>
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          order.userRole === 'Dealer'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {order.userRole}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {order.items.reduce((sum, i) => sum + i.quantity, 0)} qty ({order.items.length} sku)
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {formatINR(order.subtotal)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        label={order.paymentStatus}
                        className={PAYMENT_STATUS_STYLES[order.paymentStatus] ?? ''}
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        disabled={updatingId === order.id}
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize outline-none ${
                          ORDER_STATUS_STYLES[order.orderStatus] ?? ''
                        }`}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-sm font-bold text-slate-900">{activeOrder.orderNumber}</p>
                <p className="font-mono text-xs text-slate-500">ID: {activeOrder.id}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Buyer</p>
                  <p className="font-semibold text-slate-900">{activeOrder.userName}</p>
                  <p className="text-xs text-sky-600">{activeOrder.userRole}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Payment</p>
                  <p className="font-semibold text-slate-900">{activeOrder.paymentMethod}</p>
                  <p className="text-xs capitalize text-slate-600">
                    {activeOrder.paymentStatus}
                    {activeOrder.razorpaySignatureVerified ? ' (verified)' : ''}
                  </p>
                </div>
              </div>

              {(activeOrder.razorpayOrderId || activeOrder.razorpayPaymentId) && (
                <div className="rounded-xl border border-slate-200 p-3 text-xs">
                  <p className="font-semibold text-slate-700">Razorpay References</p>
                  <p className="mt-1 font-mono text-slate-600">
                    Order: {activeOrder.razorpayOrderId ?? '—'}
                  </p>
                  <p className="font-mono text-slate-600">
                    Payment: {activeOrder.razorpayPaymentId ?? '—'}
                  </p>
                </div>
              )}

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <MapPin className="h-4 w-4 text-sky-600" /> Delivery Address
                </h3>
                <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">
                    {activeOrder.deliveryAddress.name} • {activeOrder.deliveryAddress.phone}
                  </p>
                  <p className="mt-1">{activeOrder.deliveryAddress.addressLine}</p>
                  <p>
                    {activeOrder.deliveryAddress.city} – {activeOrder.deliveryAddress.postalCode}
                  </p>
                  {activeOrder.deliveryAddress.latitude !== undefined &&
                    activeOrder.deliveryAddress.longitude !== undefined && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${activeOrder.deliveryAddress.latitude}&mlon=${activeOrder.deliveryAddress.longitude}#map=16/${activeOrder.deliveryAddress.latitude}/${activeOrder.deliveryAddress.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
                      >
                        View pin ({activeOrder.deliveryAddress.latitude.toFixed(4)},{' '}
                        {activeOrder.deliveryAddress.longitude.toFixed(4)})
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-900">Ordered Items</h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {activeOrder.items.map((item) => (
                    <div key={item.productId} className="flex items-center gap-3 p-3">
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-12 w-12 rounded-lg object-cover bg-slate-100"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.quantity} × {formatINR(item.unitPrice)}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        {formatINR(item.lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between px-1 text-base font-bold text-slate-900">
                  <span>Subtotal</span>
                  <span>{formatINR(activeOrder.subtotal)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
