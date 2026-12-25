import { useState } from 'react';
import { Building2, Check, Mail, MapPin, Phone, X } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { reviewDealerApplication } from '../services/firebase/firestore';
import { DEALER_STATUS_STYLES, formatDateTime } from '../utils/format';
import type { DealerApplication } from '../types';

export function DealersPage({ applications }: { applications: DealerApplication[] }) {
  const { user } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDecision = async (app: DealerApplication, decision: 'approved' | 'rejected') => {
    if (!user) return;
    setError(null);
    setBusyId(app.id);
    try {
      await reviewDealerApplication(app, decision, user.uid);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update dealer status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dealer Approvals</h1>
        <p className="text-sm text-slate-500">
          Approving a dealer updates both <code className="rounded bg-slate-100 px-1">dealerApplications</code>{' '}
          and <code className="rounded bg-slate-100 px-1">users</code> atomically in Firestore.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {applications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No dealer applications submitted yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {applications.map((app) => (
            <div
              key={app.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{app.businessName}</h3>
                      <p className="text-xs text-slate-500">Contact: {app.contactName}</p>
                    </div>
                  </div>
                  <StatusBadge
                    label={app.status}
                    className={DEALER_STATUS_STYLES[app.status] ?? ''}
                  />
                </div>

                <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" /> {app.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {app.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" /> {app.address}
                  </p>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  Applied: {formatDateTime(app.createdAt)}
                  {app.reviewedAt ? ` • Reviewed: ${formatDateTime(app.reviewedAt)}` : ''}
                </p>
              </div>

              <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                <button
                  disabled={busyId === app.id || app.status === 'approved'}
                  onClick={() => handleDecision(app, 'approved')}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  {app.status === 'approved' ? 'Approved' : 'Approve Dealer'}
                </button>
                <button
                  disabled={busyId === app.id || app.status === 'rejected'}
                  onClick={() => handleDecision(app, 'rejected')}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                  {app.status === 'rejected' ? 'Rejected' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
