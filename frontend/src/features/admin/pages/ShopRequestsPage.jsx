import React, { useCallback, useEffect, useState } from 'react';
import { Check, MapPin, Phone, Store, X } from 'lucide-react';
import { adminApi } from '../api';
import { Button } from '../../../components/Button';

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
};

export const ShopRequestsPage = () => {
  const [shops, setShops] = useState([]);
  const [branches, setBranches] = useState([]);
  const [filter, setFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sRes, bRes] = await Promise.all([
        adminApi.getShopRequests(filter === 'ALL' ? {} : { status: filter }),
        adminApi.getBranches(),
      ]);
      setShops(sRes.data || []);
      setBranches(bRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleApprove = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await adminApi.approveShop(id);
      await fetchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await adminApi.rejectShop(id, 'Did not meet platform requirements');
      await fetchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await adminApi.toggleShopActive(id);
      await fetchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleBranchChange = async (shopId, branchId) => {
    setBusyId(shopId);
    setError('');
    try {
      await adminApi.assignShopBranch(shopId, branchId || null);
      await fetchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shop Registration Requests</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review laundry shop applications and approve owners to unlock their shop dashboard.
          </p>
        </div>

        <div className="flex gap-2">
          {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === tab
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading shop requests...</div>
      ) : shops.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No {filter === 'ALL' ? '' : filter.toLowerCase()} shop requests found.
        </div>
      ) : (
        <div className="space-y-4">
          {shops.map((shop) => (
            <div
              key={shop.id}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-primary-50 text-primary-600 rounded-lg">
                    <Store size={20} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{shop.name}</h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          STATUS_BADGE[shop.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {shop.status}
                      </span>
                    </div>
                    {shop.tagline && <p className="text-xs text-slate-500 mt-0.5">{shop.tagline}</p>}
                    <p className="text-xs text-slate-600 mt-1">
                      Owner: <strong>{shop.owner_name || 'N/A'}</strong> ({shop.owner_email || 'N/A'})
                    </p>
                  </div>
                </div>

                {shop.status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busyId === shop.id}
                      onClick={() => handleApprove(shop.id)}
                    >
                      <Check size={14} className="mr-1" />
                      {busyId === shop.id ? 'Processing...' : 'Approve'}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyId === shop.id}
                      onClick={() => handleReject(shop.id)}
                    >
                      <X size={14} className="mr-1" />
                      Reject
                    </Button>
                  </div>
                )}
                {shop.status === 'APPROVED' && (
                  <Button
                    size="sm"
                    variant={shop.is_active ? 'outline' : 'primary'}
                    disabled={busyId === shop.id}
                    onClick={() => handleToggleActive(shop.id)}
                  >
                    {shop.is_active ? 'Deactivate Shop' : 'Activate Shop'}
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50 rounded-lg p-3.5">
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-slate-400 shrink-0" />
                  {shop.location} {shop.area ? `(${shop.area})` : ''}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone size={14} className="text-slate-400 shrink-0" />
                  {shop.phone}
                </span>
                <span>
                  Hours: <strong>{shop.hours}</strong> • Delivery: <strong>${Number(shop.delivery_fee || 0).toFixed(2)}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold uppercase text-slate-500">Assigned Branch:</span>
                <select
                  value={shop.branch_id || ''}
                  disabled={busyId === shop.id}
                  onChange={(e) => handleBranchChange(shop.id, e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-primary-500 focus:outline-none"
                >
                  <option value="">-- Unassigned --</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.status})
                    </option>
                  ))}
                </select>
                {shop.branch_name && (
                  <span className="text-emerald-700 font-medium">Auto-routed / Assigned: {shop.branch_name}</span>
                )}
              </div>

              {shop.services?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    Proposed Services ({shop.services.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {shop.services.map((srv) => (
                      <span
                        key={srv.service_id}
                        className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-lg"
                      >
                        {srv.name} — <strong>${Number(srv.price).toFixed(2)}</strong> / {srv.unit_type}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
