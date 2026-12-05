import React, { useEffect, useState } from 'react';
import { branchApi } from '../api';
import { Button } from '../../../components/Button';

export const BranchDeliveriesCashPage = () => {
  const [readyOrders, setReadyOrders] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [handovers, setHandovers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    try {
      const [rRes, aRes, hRes, sRes] = await Promise.all([
        branchApi.getReadyDeliveries(),
        branchApi.getDeliveryAssignments(),
        branchApi.getCashHandovers(),
        branchApi.getStaff(),
      ]);
      setReadyOrders(rRes.data || []);
      setAssignments(aRes.data || []);
      setHandovers(hRes.data || []);
      setStaff((sRes.data || []).filter((s) => s.is_active));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAssignDelivery = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await branchApi.createDeliveryAssignment({
        staff_id: selectedStaffId,
        order_ids: selectedOrderIds,
      });
      setSelectedOrderIds([]);
      setSuccess('Customer delivery assignment created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyCash = async (id, status) => {
    setError('');
    setSuccess('');
    try {
      await branchApi.verifyCashHandover(id, { status });
      setSuccess(`Cash handover marked ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const pendingCashTotal = handovers
    .filter((h) => h.status === 'PENDING_VERIFICATION')
    .reduce((sum, h) => sum + Number(h.amount || 0), 0);
  const verifiedCashTotal = handovers
    .filter((h) => h.status === 'VERIFIED')
    .reduce((sum, h) => sum + Number(h.amount || 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Final Deliveries & Cash Reconciliation</h1>
        <p className="text-sm text-slate-500 mt-1">
          Assign ready orders for customer delivery and verify cash handed over by delivery staff.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending Cash Verification</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">${pendingCashTotal.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Verified Branch Cash</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">${verifiedCashTotal.toFixed(2)}</p>
        </div>
      </div>

      <form onSubmit={handleAssignDelivery} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Ready for Customer Delivery ({readyOrders.length})</h2>
          <div className="flex items-center gap-2">
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">-- Select Delivery Staff --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <Button type="submit" size="sm" disabled={selectedOrderIds.length === 0 || !selectedStaffId}>
              Assign Delivery ({selectedOrderIds.length})
            </Button>
          </div>
        </div>
        {readyOrders.length === 0 ? (
          <p className="text-sm text-slate-500">No orders currently waiting for final delivery.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {readyOrders.map((o) => (
              <label key={o.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedOrderIds.includes(o.id)}
                    onChange={() =>
                      setSelectedOrderIds((prev) =>
                        prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id]
                      )
                    }
                  />
                  <span className="font-mono text-xs">#{o.id.slice(0, 8)}</span>
                  <span className="font-medium">{o.customer_name}</span>
                  <span className="text-xs text-slate-500">{o.delivery_address}</span>
                </span>
                <span className="font-semibold text-slate-900">${Number(o.total_amount).toFixed(2)}</span>
              </label>
            ))}
          </div>
        )}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Cash Handover Verification ({handovers.length})</h2>
        {handovers.length === 0 ? (
          <p className="text-sm text-slate-500">No cash collections recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Order</th>
                  <th className="px-4 py-2.5">Staff</th>
                  <th className="px-4 py-2.5">Expected / Collected</th>
                  <th className="px-4 py-2.5">Handover Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {handovers.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3 font-mono text-xs">#{h.order_id.slice(0, 8)}</td>
                    <td className="px-4 py-3 font-medium">{h.staff_name}</td>
                    <td className="px-4 py-3">
                      ${Number(h.expected_amount).toFixed(2)} / <strong>${Number(h.amount).toFixed(2)}</strong>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        h.status === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : h.status === 'DISPUTED'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}>
                        {h.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {h.status === 'PENDING_VERIFICATION' && (
                        <>
                          <Button size="sm" onClick={() => handleVerifyCash(h.id, 'VERIFIED')}>Verify Cash</Button>
                          <Button size="sm" variant="danger" onClick={() => handleVerifyCash(h.id, 'DISPUTED')}>Dispute</Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {assignments.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Active Delivery Batches</h2>
          {assignments.map((a) => (
            <div key={a.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
              <p className="font-semibold text-slate-900">Staff: {a.staff_name} • {a.status}</p>
              {(a.items || []).map((i) => (
                <p key={i.item_id} className="text-slate-600">
                  #{i.order_id.slice(0, 8)} — {i.customer_name} ({i.order_status})
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
