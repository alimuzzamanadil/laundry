import React, { useEffect, useState } from 'react';
import { adminApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';

const INITIAL_FORM = {
  name: '',
  address: '',
  phone: '',
  email: '',
  manager_id: '',
  latitude: '23.8103',
  longitude: '90.4125',
  status: 'ACTIVE',
};

export const ManageBranchesPage = () => {
  const [branches, setBranches] = useState([]);
  const [managers, setManagers] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [polygonPoints, setPolygonPoints] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Quick create Branch Manager modal/inline state
  const [newMgr, setNewMgr] = useState({ name: '', email: '', password: '', phone: '', branch_id: '' });
  const [showMgrForm, setShowMgrForm] = useState(false);
  const [assigningBranchId, setAssigningBranchId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, mRes] = await Promise.all([
        adminApi.getBranches(),
        adminApi.getManagers(),
      ]);
      setBranches(bRes.data || []);
      setManagers(mRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load branches.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toGeoJsonPolygon = (pts) => {
    if (pts.length < 3) return null;
    const ring = pts.map(([lat, lng]) => [lng, lat]);
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([...first]);
    }
    return { type: 'Polygon', coordinates: [ring] };
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const geoJson = toGeoJsonPolygon(polygonPoints);
    if (!geoJson) {
      setError('Please click at least 3 points on the map to define the branch service area polygon.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || '',
        manager_id: form.manager_id || null,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        service_polygon: geoJson,
        status: form.status,
      };

      if (editingId) {
        await adminApi.updateBranch(editingId, payload);
        if (form.manager_id !== undefined) {
          await adminApi.assignBranchManager(editingId, form.manager_id || null);
        }
        setSuccess('Branch updated successfully.');
      } else {
        await adminApi.createBranch(payload);
        setSuccess('Branch created successfully.');
      }

      setForm(INITIAL_FORM);
      setPolygonPoints([]);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save branch.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (branch) => {
    setEditingId(branch.id);
    setForm({
      name: branch.name || '',
      address: branch.address || '',
      phone: branch.phone || '',
      email: branch.email || '',
      manager_id: branch.manager_id || '',
      latitude: String(branch.latitude ?? 23.8103),
      longitude: String(branch.longitude ?? 90.4125),
      status: branch.status || 'ACTIVE',
    });
    const ring = branch.service_polygon?.coordinates?.[0] || [];
    const pts = ring.slice(0, -1).map(([lng, lat]) => [lat, lng]);
    setPolygonPoints(pts);
    setError('');
    setSuccess('');
  };

  const handleToggleStatus = async (branch) => {
    const nextStatus = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await adminApi.updateBranch(branch.id, { status: nextStatus });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update branch status.');
    }
  };

  const handleCreateManager = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = {
        ...newMgr,
        branch_id: newMgr.branch_id || null,
      };
      const res = await adminApi.createManager(payload);
      setNewMgr({ name: '', email: '', password: '', phone: '', branch_id: '' });
      setShowMgrForm(false);
      setSuccess(
        payload.branch_id
          ? 'Branch Manager created and assigned to the selected branch.'
          : 'Branch Manager account created. You can assign them to any branch below.'
      );
      await loadData();
      if (res.data?.id && !payload.branch_id) {
        setForm((prev) => ({ ...prev, manager_id: res.data.id }));
      }
    } catch (err) {
      setError(err.message || 'Failed to create manager.');
    }
  };

  const handleAssignManagerToBranch = async (branchId, managerId) => {
    setError('');
    setSuccess('');
    setAssigningBranchId(branchId);
    try {
      await adminApi.assignBranchManager(branchId, managerId || null);
      setSuccess(managerId ? 'Branch manager assigned successfully.' : 'Branch manager unassigned.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to assign branch manager.');
    } finally {
      setAssigningBranchId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Branch & Service Area Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Create geographical branches, draw service-area polygons, and assign branch managers.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowMgrForm((v) => !v)}>
          {showMgrForm ? 'Close Manager Form' : '+ New Branch Manager'}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {showMgrForm && (
        <form onSubmit={handleCreateManager} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-800">Create Branch Manager Account</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Input label="Full Name" value={newMgr.name} onChange={(e) => setNewMgr({ ...newMgr, name: e.target.value })} required />
            <Input label="Email" type="email" value={newMgr.email} onChange={(e) => setNewMgr({ ...newMgr, email: e.target.value })} required />
            <Input label="Password" type="password" value={newMgr.password} onChange={(e) => setNewMgr({ ...newMgr, password: e.target.value })} required />
            <Input label="Phone" value={newMgr.phone} onChange={(e) => setNewMgr({ ...newMgr, phone: e.target.value })} />
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Assign to Branch
              </label>
              <select
                value={newMgr.branch_id}
                onChange={(e) => setNewMgr({ ...newMgr, branch_id: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
              >
                <option value="">-- Assign Later --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>
          <Button type="submit" size="sm">Create Manager</Button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveBranch} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit Branch' : 'Create New Branch'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(INITIAL_FORM);
                  setPolygonPoints([]);
                }}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <Input label="Branch Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Branch Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Center Latitude" type="number" step="any" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} required />
            <Input label="Center Longitude" type="number" step="any" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} required />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Assign Branch Manager</label>
            <select
              value={form.manager_id}
              onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
            >
              <option value="">-- Unassigned --</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email}) {m.branch_name ? `— ${m.branch_name}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">Polygon Vertices: {polygonPoints.length} points</p>
            <p className="mt-1">Click on the map to add vertices. At least 3 points are required.</p>
            <div className="mt-2 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPolygonPoints((pts) => pts.slice(0, -1))}
                disabled={polygonPoints.length === 0}
              >
                Undo Point
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPolygonPoints([])}
                disabled={polygonPoints.length === 0}
              >
                Clear Polygon
              </Button>
            </div>
          </div>

          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Saving...' : editingId ? 'Update Branch' : 'Create Branch'}
          </Button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Interactive Service Area Map</h3>
            <span className="text-xs text-slate-500">Blue = existing branches · Green = drawing</span>
          </div>
          <BranchPolygonMap
            mode="draw"
            branches={branches.filter((b) => b.id !== editingId)}
            polygonPoints={polygonPoints}
            onPolygonChange={setPolygonPoints}
            height="460px"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">All Branches ({branches.length})</h2>
        </div>
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading branches...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Branch</th>
                  <th className="px-6 py-3">Manager</th>
                  <th className="px-6 py-3">Shops</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{b.name}</p>
                      <p className="text-xs text-slate-500">{b.address}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      <select
                        value={b.manager_id || ''}
                        disabled={assigningBranchId === b.id}
                        onChange={(e) => handleAssignManagerToBranch(b.id, e.target.value)}
                        className="w-full max-w-[240px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-primary-500 focus:outline-none"
                      >
                        <option value="">-- Unassigned --</option>
                        {managers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.email})
                          </option>
                        ))}
                      </select>
                      {b.manager_name && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Current: {b.manager_name} ({b.manager_email})
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {b.shops?.length > 0 ? (
                        <div className="space-y-1">
                          <span className="text-xs font-semibold text-slate-800">{b.shops.length} shop(s)</span>
                          <div className="flex flex-wrap gap-1">
                            {b.shops.map((sh) => (
                              <span
                                key={sh.id}
                                className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                              >
                                {sh.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No shops yet</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{b.phone}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        b.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(b)}>Edit</Button>
                      <Button variant="secondary" size="sm" onClick={() => handleToggleStatus(b)}>
                        {b.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
