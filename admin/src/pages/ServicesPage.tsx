import { useState } from 'react';
import { Calendar, MapPin, Phone } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { updateServiceStatus } from '../services/firebase/firestore';
import { formatDateTime, SERVICE_STATUS_STYLES } from '../utils/format';
import type { ServiceRequest, ServiceStatus } from '../types';

const STATUS_OPTIONS: ServiceStatus[] = [
  'pending',
  'assigned',
  'in_progress',
  'completed',
  'rejected',
];

export function ServicesPage({ requests }: { requests: ServiceRequest[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStatusChange = async (req: ServiceRequest, nextStatus: ServiceStatus) => {
    setError(null);
    setBusyId(req.id);
    try {
      await updateServiceStatus(req, nextStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update service request.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Desk</h1>
        <p className="text-sm text-slate-500">
          Manage customer purifier installation, maintenance, and repair bookings in real time.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No service requests submitted yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {requests.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{req.customerName}</p>
                  {req.productName && (
                    <p className="text-xs font-medium text-sky-600">{req.productName}</p>
                  )}
                </div>
                <StatusBadge
                  label={req.status}
                  className={SERVICE_STATUS_STYLES[req.status] ?? ''}
                />
              </div>

              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{req.issue}</p>

              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400" /> {req.phone}
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" /> Preferred date:{' '}
                  {req.preferredDate}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> {req.address}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-400">
                  Submitted: {formatDateTime(req.createdAt)}
                </span>
                <select
                  disabled={busyId === req.id}
                  value={req.status}
                  onChange={(e) => handleStatusChange(req, e.target.value as ServiceStatus)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium outline-none focus:border-sky-500"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
