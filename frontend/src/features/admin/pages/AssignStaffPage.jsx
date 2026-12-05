import React, { useEffect, useState } from 'react';
import { adminApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Modal } from '../../../components/Modal';

export const AssignStaffPage = () => {
  const [orders, setOrders] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [taskType, setTaskType] = useState('PICKUP');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Create Staff Modal state
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [staffSaving, setStaffSaving] = useState(false);
  const [staffError, setStaffError] = useState('');

  const loadData = () => {
    adminApi.getAllOrders().then((res) => setOrders(res.data));
    adminApi.getStaff().then((res) => setStaffList(res.data));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setStaffSaving(true);
    setStaffError('');
    try {
      const res = await adminApi.createStaff(staffForm);
      setStaffList((prev) => [...prev, res.data]);
      setSelectedStaff(res.data.id);
      setStaffForm({ name: '', email: '', phone: '', password: '' });
      setIsStaffModalOpen(false);
      setMessage(`Staff member "${res.data.name}" created and selected!`);
    } catch (err) {
      setStaffError(err.message);
    } finally {
      setStaffSaving(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !selectedStaff) return;
    setLoading(true);
    setMessage('');

    try {
      await adminApi.assignDelivery({
        order_id: selectedOrder,
        staff_id: selectedStaff,
        task_type: taskType,
        notes,
      });
      setMessage('Staff successfully assigned to order!');
      setSelectedOrder('');
      setNotes('');
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assign Pickup / Delivery Staff</h1>
          <p className="text-sm text-slate-500 mt-1">Dispatch couriers for laundry pickup or dropoff tasks</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setIsStaffModalOpen(true)}>
          + Add Delivery Staff
        </Button>
      </div>

      {message && (
        <div className="p-3 bg-primary-50 text-primary-700 border border-primary-200 text-sm rounded-lg">
          {message}
        </div>
      )}

      <form onSubmit={handleAssign} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Select Order</label>
          <select
            value={selectedOrder}
            onChange={(e) => setSelectedOrder(e.target.value)}
            required
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
          >
            <option value="">-- Choose an Order --</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                #{o.id.slice(0, 8)} - {o.customer_name} ({o.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Assign Staff Member</label>
          <select
            value={selectedStaff}
            onChange={(e) => setSelectedStaff(e.target.value)}
            required
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
          >
            <option value="">-- Choose Staff / Courier --</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.phone || s.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Task Type</label>
          <select
            value={taskType}
            onChange={(e) => setTaskType(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
          >
            <option value="PICKUP">Pickup From Customer</option>
            <option value="DELIVERY">Deliver Clean Laundry</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Instructions / Route Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Gate code, call upon arrival, etc."
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <Button type="submit" variant="primary" disabled={loading} className="w-full">
          {loading ? 'Assigning...' : 'Dispatch Assignment'}
        </Button>
      </form>

      <Modal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        title="Add Delivery Staff Account"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          {staffError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
              {staffError}
            </div>
          )}
          <Input
            label="Full Name"
            id="staff-name"
            required
            value={staffForm.name}
            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
            placeholder="Alex Rider"
          />
          <Input
            label="Email Address"
            id="staff-email"
            type="email"
            required
            value={staffForm.email}
            onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
            placeholder="driver@laundry.com"
          />
          <Input
            label="Phone Number"
            id="staff-phone"
            value={staffForm.phone}
            onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
            placeholder="+1-800-555-0199"
          />
          <Input
            label="Temporary Password"
            id="staff-password"
            type="password"
            required
            minLength={6}
            value={staffForm.password}
            onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
            placeholder="Minimum 6 characters"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsStaffModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={staffSaving}>
              {staffSaving ? 'Creating...' : 'Create Staff'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
