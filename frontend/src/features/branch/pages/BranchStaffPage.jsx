import React, { useEffect, useState } from 'react';
import { branchApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';

export const BranchStaffPage = () => {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', vehicle_type: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStaff = async () => {
    setLoading(true);
    try {
      const res = await branchApi.getStaff();
      setStaff(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await branchApi.createStaff(form);
      setForm({ name: '', email: '', password: '', phone: '', vehicle_type: '' });
      await loadStaff();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await branchApi.updateStaff(member.id, { is_active: !member.is_active });
      await loadStaff();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Branch Delivery Staff</h1>
        <p className="text-sm text-slate-500 mt-1">Manage delivery personnel assigned to your branch.</p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}

      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-800">Add Delivery Staff Member</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Vehicle" placeholder="Bike / Van" value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} />
        </div>
        <Button type="submit" size="sm">Add Staff</Button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading staff...</div>
        ) : (
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Staff Member</th>
                <th className="px-6 py-3">Vehicle</th>
                <th className="px-6 py-3">Availability</th>
                <th className="px-6 py-3">Active Tasks</th>
                <th className="px-6 py-3">Status</th>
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
                      (m.availability || (m.active_assignments > 0 ? 'BUSY' : 'FREE')) === 'FREE'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {m.availability || (m.active_assignments > 0 ? 'BUSY' : 'FREE')}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800">{m.active_assignments}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${m.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                      {m.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button size="sm" variant="outline" onClick={() => handleToggleActive(m)}>
                      {m.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
