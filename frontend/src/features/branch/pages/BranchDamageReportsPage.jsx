import React, { useEffect, useState } from 'react';
import { branchApi } from '../api';
import { Button } from '../../../components/Button';

export const BranchDamageReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReports = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await branchApi.getDamageReports();
      const rows = res.data || [];
      setReports(rows);
      const nextDrafts = {};
      rows.forEach((r) => {
        nextDrafts[r.id] = {
          manager_feedback: r.manager_feedback || '',
          refund_amount: String(r.refund_amount ?? 0),
          refund_status: r.refund_status || 'NONE',
        };
      });
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const updateDraft = (id, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handleRespond = async (e, report) => {
    e.preventDefault();
    const draft = drafts[report.id] || {};
    setBusyId(report.id);
    setError('');
    setSuccess('');
    try {
      const amount = Number(draft.refund_amount || 0);
      await branchApi.respondDamageReport(report.id, {
        manager_feedback: draft.manager_feedback,
        refund_amount: amount,
        refund_status: amount > 0 && draft.refund_status === 'NONE' ? 'APPROVED' : draft.refund_status,
      });
      setSuccess(`Feedback and refund update sent for Order #${report.order_id.slice(0, 8)}.`);
      await loadReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customer Damage Reports &amp; Refunds</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review customer damage claims, contact customers, provide feedback, and issue refunds for severe damage.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading damage reports...</p>
      ) : reports.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No damage reports submitted for your branch.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => {
            const draft = drafts[r.id] || { manager_feedback: '', refund_amount: '0', refund_status: 'NONE' };
            return (
              <form
                key={r.id}
                onSubmit={(e) => handleRespond(e, r)}
                className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        Order #{r.order_id.slice(0, 8)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        r.severity === 'SEVERE'
                          ? 'bg-rose-100 text-rose-700'
                          : r.severity === 'MODERATE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}>
                        {r.severity} DAMAGE
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        r.status === 'CUSTOMER_VERIFIED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : r.status === 'DISPUTED'
                            ? 'bg-rose-100 text-rose-700'
                            : r.status === 'MANAGER_RESPONDED'
                              ? 'bg-primary-100 text-primary-700'
                              : 'bg-amber-100 text-amber-800'
                      }`}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Customer: <strong>{r.customer_name}</strong> • Phone: <strong>{r.contact_phone}</strong> • Email:{' '}
                      <strong>{r.contact_email}</strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      Shop: {r.shop_name || 'N/A'} • Order Total: <strong>${Number(r.total_amount || 0).toFixed(2)}</strong>
                    </p>
                  </div>
                  <span className="text-xs text-slate-400">{new Date(r.created_at).toLocaleString()}</span>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                  <strong>Customer Claim:</strong> {r.description}
                </div>

                {r.customer_verification_notes && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                    <strong>Customer Verification Note:</strong> {r.customer_verification_notes}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end text-xs">
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Manager Feedback</label>
                    <textarea
                      rows={2}
                      required
                      value={draft.manager_feedback}
                      onChange={(e) => updateDraft(r.id, 'manager_feedback', e.target.value)}
                      placeholder="Explain inspection findings and compensation..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Refund Amount ($ max {Number(r.total_amount || 0).toFixed(2)})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max={Number(r.total_amount || 0)}
                      value={draft.refund_amount}
                      onChange={(e) => updateDraft(r.id, 'refund_amount', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Refund Status</label>
                    <select
                      value={draft.refund_status}
                      onChange={(e) => updateDraft(r.id, 'refund_status', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    >
                      <option value="NONE">No Refund</option>
                      <option value="APPROVED">Approved (Pending Payout)</option>
                      <option value="PAID">Paid / Refunded</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={busyId === r.id}>
                    {busyId === r.id ? 'Sending...' : 'Send Feedback & Refund Decision'}
                  </Button>
                </div>
              </form>
            );
          })}
        </div>
      )}
    </div>
  );
};
