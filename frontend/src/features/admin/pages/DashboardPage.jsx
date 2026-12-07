import React, { useEffect, useState } from 'react';
import { adminApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';

export const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [report, setReport] = useState(null);
  const [pricingForm, setPricingForm] = useState({ per_km_rate: '1.50', base_fee: '0.00', min_fee: '1.00' });
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingMsg, setPricingMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminApi.getDashboardStats(),
      adminApi.getPlatformReport().catch(() => ({ data: null })),
      adminApi.getDeliveryPricing().catch(() => ({ data: null })),
    ])
      .then(([statsRes, reportRes, pricingRes]) => {
        setStats(statsRes.data);
        setReport(reportRes.data);
        if (pricingRes?.data) {
          setPricingForm({
            per_km_rate: String(pricingRes.data.per_km_rate ?? 1.5),
            base_fee: String(pricingRes.data.base_fee ?? 0),
            min_fee: String(pricingRes.data.min_fee ?? 1),
          });
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleSavePricing = async (e) => {
    e.preventDefault();
    setSavingPricing(true);
    setPricingMsg('');
    try {
      await adminApi.updateDeliveryPricing({
        per_km_rate: Number(pricingForm.per_km_rate),
        base_fee: Number(pricingForm.base_fee || 0),
        min_fee: Number(pricingForm.min_fee || 0),
      });
      setPricingMsg('System distance-based delivery pricing updated.');
    } catch (err) {
      setPricingMsg(err.message);
    } finally {
      setSavingPricing(false);
    }
  };

  if (loading) return <p className="text-sm text-slate-500">Loading dashboard metrics...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Operations Overview</h1>
        <p className="text-sm text-slate-500 mt-1">Real-time multi-branch KPIs, branches, shops, and order metrics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Revenue</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">${(stats?.totalRevenue || 0).toFixed(2)}</p>
        </div>

        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Orders</p>
          <p className="text-3xl font-extrabold text-primary-600 mt-2">{stats?.activeOrders || 0}</p>
        </div>

        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Branches</p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">
            {report?.branches?.active_branches ?? 0} / {report?.branches?.total_branches ?? 0}
          </p>
        </div>

        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Registered Customers</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{stats?.totalCustomers || 0}</p>
        </div>
      </div>

      <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">System Delivery Pricing (Distance-Based)</h2>
          <p className="text-xs text-slate-500">
            Configure the platform-wide per-kilometer delivery charge calculated from the selected shop to the customer&apos;s pickup location.
          </p>
        </div>
        {pricingMsg && <p className="text-xs font-medium text-emerald-700">{pricingMsg}</p>}
        <form onSubmit={handleSavePricing} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Input
            label="Rate Per KM ($)"
            type="number"
            step="0.01"
            min="0"
            value={pricingForm.per_km_rate}
            onChange={(e) => setPricingForm({ ...pricingForm, per_km_rate: e.target.value })}
            required
          />
          <Input
            label="Base Fee ($)"
            type="number"
            step="0.01"
            min="0"
            value={pricingForm.base_fee}
            onChange={(e) => setPricingForm({ ...pricingForm, base_fee: e.target.value })}
          />
          <Input
            label="Minimum Fee ($)"
            type="number"
            step="0.01"
            min="0"
            value={pricingForm.min_fee}
            onChange={(e) => setPricingForm({ ...pricingForm, min_fee: e.target.value })}
          />
          <Button type="submit" size="sm" disabled={savingPricing}>
            {savingPricing ? 'Saving...' : 'Save Delivery Rate'}
          </Button>
        </form>
      </div>

      {report?.branchPerformance?.length > 0 && (
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
          <h2 className="text-base font-bold text-slate-800 mb-4">Branch Performance</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Branch</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Orders</th>
                  <th className="px-4 py-2.5">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.branchPerformance.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{b.name}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        b.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{b.order_count}</td>
                    <td className="px-4 py-2.5 font-semibold">${Number(b.revenue).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white p-6 border border-slate-200 rounded-xl">
        <h2 className="text-base font-bold text-slate-800 mb-4">Orders Status Distribution</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {stats?.statusBreakdown?.map((st) => (
            <div key={st.status} className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-center">
              <span className="text-xs font-medium text-slate-500 block">{st.status}</span>
              <span className="text-lg font-bold text-slate-900 mt-1">{st.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
