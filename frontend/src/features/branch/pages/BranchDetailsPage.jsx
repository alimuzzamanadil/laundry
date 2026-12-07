import React, { useEffect, useState } from 'react';
import { branchApi } from '../api';
import { Button } from '../../../components/Button';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';

export const BranchDetailsPage = () => {
  const [branches, setBranches] = useState([]);
  const [staff, setStaff] = useState([]);
  const [unassignedStaff, setUnassignedStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [bRes, sRes, uRes] = await Promise.all([
        branchApi.getMyBranches(),
        branchApi.getStaff(),
        branchApi.getUnassignedStaff(),
      ]);
      setBranches(bRes.data || []);
      setStaff(sRes.data || []);
      setUnassignedStaff(uRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAssign = async (staffId) => {
    setError('');
    setSuccess('');
    try {
      await branchApi.assignStaffToBranch(staffId);
      setSuccess('Staff member assigned to your branch.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUnassign = async (staffId) => {
    setError('');
    setSuccess('');
    try {
      await branchApi.unassignFromBranch ? null : null;
      await branchApi.unassignStaffFromBranch(staffId);
      setSuccess('Staff member unassigned from your branch.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="py-12 text-sm text-slate-500">Loading branch details...</div>;
  }

  const branch = branches[0] || null;
  const shops = branches.flatMap((b) => b.shops || []);
  const freeStaffCount = staff.filter((s) => s.availability === 'FREE' && s.is_active).length;
  const busyStaffCount = staff.filter((s) => s.availability === 'BUSY').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Branch Details</h1>
        <p className="text-sm text-slate-500 mt-1">
          View your branch profile, service area, assigned laundry shops, and live staff availability.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>}

      {branch ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{branch.name}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                branch.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
              }`}>
                {branch.status}
              </span>
            </div>
            <div className="text-sm text-slate-600 space-y-1.5">
              <p><strong>Address:</strong> {branch.address}</p>
              <p><strong>Phone:</strong> {branch.phone}</p>
              {branch.email && <p><strong>Email:</strong> {branch.email}</p>}
              <p><strong>Manager:</strong> {branch.manager_name || 'You'}</p>
              <p><strong>Coordinates:</strong> {branch.latitude}, {branch.longitude}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-lg font-bold text-slate-900">{shops.length}</p>
                <p className="text-xs text-slate-500">Shops</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-lg font-bold text-emerald-700">{freeStaffCount}</p>
                <p className="text-xs text-emerald-700">Free Staff</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-lg font-bold text-amber-700">{busyStaffCount}</p>
                <p className="text-xs text-amber-700">Busy Staff</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">Branch Service Area Polygon</h3>
            <BranchPolygonMap
              mode="view"
              center={[Number(branch.latitude || 23.8103), Number(branch.longitude || 90.4125)]}
              branches={branches}
              height="300px"
            />
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
          No branch is assigned to your account.
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Laundry Shops in Branch ({shops.length})</h2>
        {shops.length === 0 ? (
          <p className="text-sm text-slate-500">No laundry shops assigned to this branch yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shops.map((sh) => (
              <div key={sh.id} className="rounded-lg border border-slate-200 p-4 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-slate-900">{sh.name}</p>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${
                    sh.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {sh.status}
                  </span>
                </div>
                <p className="text-slate-600">{sh.location}</p>
                <p className="text-slate-500">{sh.phone}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Branch Delivery Staff ({staff.length})</h2>
        </div>
        {staff.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No delivery staff assigned to your branch yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Staff Member</th>
                  <th className="px-6 py-3">Vehicle</th>
                  <th className="px-6 py-3">Availability</th>
                  <th className="px-6 py-3">Active Tasks</th>
                  <th className="px-6 py-3">Account</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((m) => (
                  <tr key={m.id}>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.email} • {m.phone || 'No phone'}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{m.vehicle_type || 'Standard'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        m.availability === 'FREE'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {m.availability}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">{m.active_assignments}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        m.is_active ? 'bg-slate-100 text-slate-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {m.is_active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={m.active_assignments > 0}
                        onClick={() => handleUnassign(m.id)}
                        title={m.active_assignments > 0 ? 'Complete active tasks before unassigning' : 'Unassign from branch'}
                      >
                        Unassign
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Unassigned Delivery Staff ({unassignedStaff.length})</h2>
          <p className="text-xs text-slate-500 mt-0.5">Available staff not currently assigned to any branch.</p>
        </div>
        {unassignedStaff.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No unassigned delivery staff available.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {unassignedStaff.map((u) => (
              <div key={u.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email} • {u.phone || 'No phone'} • {u.vehicle_type || 'Standard'}</p>
                </div>
                <Button size="sm" onClick={() => handleAssign(u.id)}>
                  Assign to My Branch
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
