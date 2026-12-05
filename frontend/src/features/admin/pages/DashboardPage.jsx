import React, { useEffect, useState } from 'react';
import { adminApi } from '../api';

export const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminApi.getDashboardStats(),
      adminApi.getPlatformReport().catch(() => ({ data: null })),
    ])
      .then(([statsRes, reportRes]) => {
        setStats(statsRes.data);
        setReport(reportRes.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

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
