import React, { useEffect, useState } from 'react';
import { branchApi } from '../api';
import { Button } from '../../../components/Button';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';

export const BranchPickupsPage = () => {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [report, setReport] = useState(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, aRes, sRes, rRes] = await Promise.all([
        branchApi.getPendingPickups(),
        branchApi.getPickupAssignments(),
        branchApi.getStaff(),
        branchApi.getBranchReport().catch(() => ({ data: null })),
      ]);
      setPendingOrders(pRes.data || []);
      setAssignments(aRes.data || []);
      setStaff((sRes.data || []).filter((s) => s.is_active));
      setReport(rRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleOrder = (id) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAssignBulk = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (selectedOrderIds.length === 0 || !selectedStaffId) {
      setError('Select at least one order and a delivery staff member.');
      return;
    }
    try {
      await branchApi.createPickupAssignment({
        staff_id: selectedStaffId,
        order_ids: selectedOrderIds,
        notes,
      });
      setSelectedOrderIds([]);
      setNotes('');
      setSuccess('Bulk pickup assignment created and staff notified.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyReturnedOrder = async (orderId) => {
    setError('');
    setSuccess('');
    try {
      await branchApi.verifyPickupReceipt({ order_ids: [orderId] });
      setSuccess(`Order #${orderId.slice(0, 8)} verified as received at branch.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Branch Pickup Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Select pending pickup orders, group them into staff assignments, and verify returned laundry.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Pending Pickups</p>
          <p className="text-2xl font-bold text-primary-600 mt-1">{pendingOrders.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Active Staff</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{report?.activeStaff ?? staff.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Pickup Batches</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{assignments.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Verified Cash</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            ${(report?.cashByStatus?.find((c) => c.status === 'VERIFIED')?.total || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {pendingOrders.some((o) => o.pickup_lat != null && o.pickup_lng != null) && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2">
          <h2 className="text-sm font-semibold text-slate-800">Pending Pickup Locations Map</h2>
          <BranchPolygonMap
            mode="view"
            markers={pendingOrders
              .filter((o) => o.pickup_lat != null && o.pickup_lng != null)
              .map((o) => ({
                lat: o.pickup_lat,
                lng: o.pickup_lng,
                popup: `<strong>#${o.id.slice(0, 8)}</strong><br/>${o.customer_name}<br/>${o.pickup_address}`,
              }))}
            height="280px"
          />
        </div>
      )}

      <form onSubmit={handleAssignBulk} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Pending Pickup Orders ({pendingOrders.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">-- Select Delivery Staff --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.active_assignments} active)
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Assignment notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit" size="sm" disabled={selectedOrderIds.length === 0 || !selectedStaffId}>
              Assign Selected ({selectedOrderIds.length})
            </Button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading pending pickups...</p>
        ) : pendingOrders.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No pending pickup orders right now.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Select</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Pickup Address</th>
                  <th className="px-4 py-3">Shop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedOrderIds.includes(o.id)}
                        onChange={() => toggleOrder(o.id)}
                        className="h-4 w-4 rounded border-slate-300 text-primary-600"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">#{o.id.slice(0, 8)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{o.customer_name}</p>
                      <p className="text-xs text-slate-500">{o.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{o.pickup_address}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{o.shop_name || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Active & Recent Pickup Assignments</h2>
        {assignments.length === 0 ? (
          <p className="text-sm text-slate-500">No pickup assignments yet.</p>
        ) : (
          <div className="space-y-4">
            {assignments.map((a) => (
              <div key={a.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Staff: {a.staff_name} ({a.staff_phone || 'No phone'})
                    </p>
                    <p className="text-xs text-slate-500">
                      Assigned {new Date(a.assigned_at).toLocaleString()} • Status: <strong>{a.status}</strong>
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {(a.items || []).map((item) => (
                    <div key={item.item_id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold">#{item.order_id.slice(0, 8)}</span> — {item.customer_name} ({item.pickup_address})
                        {item.failure_reason && (
                          <span className="ml-2 text-rose-600">Failed: {item.failure_reason}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{item.order_status}</span>
                        {item.order_status === 'PICKED_UP' && (
                          <Button size="sm" onClick={() => handleVerifyReturnedOrder(item.order_id)}>
                            Verify Received at Branch
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
