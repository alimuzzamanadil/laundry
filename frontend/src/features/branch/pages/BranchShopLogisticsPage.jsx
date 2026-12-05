import React, { useEffect, useState } from 'react';
import { branchApi } from '../api';
import { Button } from '../../../components/Button';

export const BranchShopLogisticsPage = () => {
  const [branchShops, setBranchShops] = useState([]);
  const [atBranch, setAtBranch] = useState([]);
  const [monitor, setMonitor] = useState([]);
  const [readyOrders, setReadyOrders] = useState([]);
  const [collections, setCollections] = useState([]);
  const [staff, setStaff] = useState([]);

  const [selectedReadyIds, setSelectedReadyIds] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    try {
      const [brRes, abRes, monRes, rdyRes, colRes, stfRes] = await Promise.all([
        branchApi.getMyBranches().catch(() => ({ data: [] })),
        branchApi.getAtBranchOrders(),
        branchApi.getShopMonitor(),
        branchApi.getReadyForCollection(),
        branchApi.getCollectionAssignments(),
        branchApi.getStaff(),
      ]);
      const branches = brRes.data || [];
      setBranchShops(branches.flatMap((b) => b.shops || []));
      setAtBranch(abRes.data || []);
      setMonitor(monRes.data || []);
      setReadyOrders(rdyRes.data || []);
      setCollections(colRes.data || []);
      setStaff((stfRes.data || []).filter((s) => s.is_active));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Group RECEIVED_AT_BRANCH orders by shop
  const groupedAtBranch = atBranch.reduce((acc, ord) => {
    const key = ord.shop_id;
    if (!acc[key]) {
      acc[key] = { shop_id: key, shop_name: ord.shop_name, shop_location: ord.shop_location, orders: [] };
    }
    acc[key].orders.push(ord);
    return acc;
  }, {});

  const handleHandoverShopGroup = async (orderIds) => {
    setError('');
    setSuccess('');
    try {
      await branchApi.handoverToShops({ order_ids: orderIds });
      setSuccess(`Handed over ${orderIds.length} order(s) to laundry shop.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssignCollection = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await branchApi.createCollectionAssignment({
        staff_id: selectedStaffId,
        order_ids: selectedReadyIds,
      });
      setSelectedReadyIds([]);
      setSuccess('Shop collection assignment created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyCollection = async (orderId) => {
    setError('');
    setSuccess('');
    try {
      await branchApi.verifyCollectionReceipt({ order_ids: [orderId] });
      setSuccess(`Order #${orderId.slice(0, 8)} verified at branch and marked READY_FOR_DELIVERY.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Shop Distribution & Collection</h1>
        <p className="text-sm text-slate-500 mt-1">
          Hand over branch-received laundry to shops, monitor processing, and assign staff to collect completed orders.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>}

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Shops Assigned to Your Branch ({branchShops.length})
        </h2>
        {branchShops.length === 0 ? (
          <p className="text-sm text-slate-500">No laundry shops are assigned to your branch yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {branchShops.map((sh) => (
              <div key={sh.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-900 text-sm">{sh.name}</p>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${
                    sh.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {sh.status}
                  </span>
                </div>
                <p className="text-slate-500">{sh.location}</p>
                <p className="text-slate-500">{sh.phone}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">1. Ready for Shop Handover (Grouped by Shop)</h2>
        {Object.keys(groupedAtBranch).length === 0 ? (
          <p className="text-sm text-slate-500">No orders waiting at branch for shop handover.</p>
        ) : (
          <div className="space-y-4">
            {Object.values(groupedAtBranch).map((group) => (
              <div key={group.shop_id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{group.shop_name}</p>
                    <p className="text-xs text-slate-500">{group.shop_location} • {group.orders.length} order(s)</p>
                  </div>
                  <Button size="sm" onClick={() => handleHandoverShopGroup(group.orders.map((o) => o.id))}>
                    Hand Over All ({group.orders.length}) to Shop
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {group.orders.map((o) => (
                    <span key={o.id} className="px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                      #{o.id.slice(0, 8)} • {o.customer_name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">2. Shop Processing Monitor ({monitor.length})</h2>
        {monitor.length === 0 ? (
          <p className="text-sm text-slate-500">No orders currently at laundry shops.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Order</th>
                  <th className="px-4 py-2.5">Shop</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monitor.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">#{o.id.slice(0, 8)}</td>
                    <td className="px-4 py-2.5 font-medium">{o.shop_name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{o.customer_name}</td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded bg-primary-50 text-primary-700 text-xs font-semibold">
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form onSubmit={handleAssignCollection} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">3. Assign Shop Collection ({readyOrders.length})</h2>
          <div className="flex items-center gap-2">
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">-- Select Staff --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <Button type="submit" size="sm" disabled={selectedReadyIds.length === 0 || !selectedStaffId}>
              Assign Collection ({selectedReadyIds.length})
            </Button>
          </div>
        </div>
        {readyOrders.length === 0 ? (
          <p className="text-sm text-slate-500">No completed shop orders awaiting collection.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {readyOrders.map((o) => (
              <label key={o.id} className="py-2.5 flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedReadyIds.includes(o.id)}
                  onChange={() =>
                    setSelectedReadyIds((prev) =>
                      prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id]
                    )
                  }
                />
                <span className="font-mono text-xs">#{o.id.slice(0, 8)}</span>
                <span className="font-semibold">{o.shop_name}</span>
                <span className="text-xs text-slate-500">({o.shop_location}) — {o.customer_name}</span>
              </label>
            ))}
          </div>
        )}
      </form>

      {collections.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">4. Shop Collection Assignments</h2>
          {collections.map((c) => (
            <div key={c.id} className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <p className="font-semibold text-sm text-slate-900">
                Staff: {c.staff_name} • Status: {c.status}
              </p>
              {(c.items || []).map((item) => (
                <div key={item.item_id} className="flex items-center justify-between py-1.5 border-t border-slate-100">
                  <span>
                    <strong>#{item.order_id.slice(0, 8)}</strong> — {item.shop_name} ({item.order_status})
                  </span>
                  {item.order_status === 'COLLECTED_FROM_SHOP' && (
                    <Button size="sm" onClick={() => handleVerifyCollection(item.order_id)}>
                      Verify Returned to Branch
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
