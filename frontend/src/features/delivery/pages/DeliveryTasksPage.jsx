import React, { useEffect, useState, useCallback } from 'react';
import { deliveryApi } from '../api';
import { DeliveryTaskCard } from '../components/DeliveryTaskCard';
import { Button } from '../../../components/Button';
import { Modal } from '../../../components/Modal';
import { Input } from '../../../components/Input';

const FILTERS = [
  { key: 'ALL', label: 'All Tasks' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'DONE', label: 'Completed / Failed' },
];

export const DeliveryTasksPage = () => {
  const [tasks, setTasks] = useState([]);
  const [pickupAssignments, setPickupAssignments] = useState([]);
  const [collectionAssignments, setCollectionAssignments] = useState([]);
  const [customerDeliveries, setCustomerDeliveries] = useState([]);
  const [myCollections, setMyCollections] = useState([]);
  const [filter, setFilter] = useState('ACTIVE');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [cashModalItem, setCashModalItem] = useState(null);
  const [cashAmount, setCashAmount] = useState('');
  const [cashNotes, setCashNotes] = useState('');
  const [submittingCash, setSubmittingCash] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [legacyRes, pickupRes, collectionRes, custDelRes, cashRes] = await Promise.all([
        deliveryApi.getMyTasks(),
        deliveryApi.getMyPickupAssignments().catch(() => ({ data: [] })),
        deliveryApi.getMyCollectionAssignments().catch(() => ({ data: [] })),
        deliveryApi.getMyCustomerDeliveries().catch(() => ({ data: [] })),
        deliveryApi.getMyCollections().catch(() => ({ data: [] })),
      ]);
      setTasks(legacyRes.data || []);
      setPickupAssignments(pickupRes.data || []);
      setCollectionAssignments(collectionRes.data || []);
      setCustomerDeliveries(custDelRes.data || []);
      setMyCollections(cashRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleStatusChange = async (taskId, payload) => {
    setUpdatingId(taskId);
    setError('');
    try {
      await deliveryApi.updateTaskStatus(taskId, payload);
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePickupItem = async (itemId, status) => {
    let failure_reason;
    if (status === 'FAILED') {
      failure_reason = window.prompt('Enter reason for failed pickup:');
      if (!failure_reason) return;
    }
    setError('');
    try {
      await deliveryApi.updatePickupItem(itemId, { status, failure_reason });
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReturnToBranch = async (assignmentId) => {
    setError('');
    try {
      await deliveryApi.returnPickupAssignmentToBranch(assignmentId);
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCollectionItem = async (itemId, status) => {
    let failure_reason;
    if (status === 'FAILED') {
      failure_reason = window.prompt('Enter reason for failed shop collection:');
      if (!failure_reason) return;
    }
    setError('');
    try {
      await deliveryApi.updateCollectionItem(itemId, { status, failure_reason });
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReturnCollectionToBranch = async (assignmentId) => {
    setError('');
    try {
      await deliveryApi.returnCollectionAssignmentToBranch(assignmentId);
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDispatchDelivery = async (itemId) => {
    setError('');
    try {
      await deliveryApi.dispatchCustomerDelivery(itemId);
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const openCashModal = (item) => {
    setError('');
    setCashModalItem(item);
    setCashAmount(Number(item.total_amount || 0).toFixed(2));
    setCashNotes('');
  };

  const handleConfirmCashDelivery = async (e) => {
    e.preventDefault();
    if (!cashModalItem) return;
    const collected_amount = Number(cashAmount);
    if (Number.isNaN(collected_amount) || collected_amount < 0) {
      setError('Please enter a valid non-negative cash amount.');
      return;
    }
    setSubmittingCash(true);
    setError('');
    try {
      await deliveryApi.completeCustomerDelivery(cashModalItem.item_id, {
        collected_amount,
        notes: cashNotes.trim() || undefined,
      });
      setCashModalItem(null);
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingCash(false);
    }
  };

  const handleFailDelivery = async (itemId) => {
    const failure_reason = window.prompt('Enter reason for unsuccessful delivery:');
    if (!failure_reason) return;
    setError('');
    try {
      await deliveryApi.failCustomerDelivery(itemId, { failure_reason });
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'ACTIVE') return t.status === 'PENDING' || t.status === 'IN_PROGRESS';
    if (filter === 'DONE') return t.status === 'COMPLETED' || t.status === 'FAILED';
    return true;
  });

  const activeCount = tasks.filter((t) => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length;
  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Delivery Tasks</h1>
          <p className="text-sm text-slate-500 mt-1">
            View assigned pickups and deliveries and update their status in real time.
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-center">
            <span className="block font-bold text-lg text-primary-600">{activeCount}</span>
            <span className="text-slate-500">Active</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-center">
            <span className="block font-bold text-lg text-emerald-600">{completedCount}</span>
            <span className="text-slate-500">Completed</span>
          </div>
        </div>
      </div>

      {customerDeliveries.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Customer Delivery Assignments</h2>
          {customerDeliveries.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <p className="text-sm font-bold text-slate-900">Delivery Batch #{a.id.slice(0, 8)}</p>
                <span className="text-xs font-semibold text-slate-600">{a.status}</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(a.items || []).map((item) => (
                  <div key={item.item_id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-800">
                        Order #{item.order_id.slice(0, 8)} — {item.customer_name} ({item.customer_phone})
                      </p>
                      <p className="text-slate-500">
                        {item.delivery_address} • Collect Cash: <strong>${Number(item.total_amount).toFixed(2)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{item.order_status}</span>
                      {item.order_status === 'DELIVERY_ASSIGNED' && (
                        <Button size="sm" variant="outline" onClick={() => handleDispatchDelivery(item.item_id)}>
                          Start Delivery
                        </Button>
                      )}
                      {(item.order_status === 'DELIVERY_ASSIGNED' || item.order_status === 'OUT_FOR_DELIVERY') && (
                        <>
                          <Button size="sm" onClick={() => openCashModal(item)}>
                            Deliver & Collect Cash
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => handleFailDelivery(item.item_id)}>
                            Failed
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {myCollections.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">My Cash Collections & Handover Status</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {myCollections.map((c) => (
              <div key={c.id} className="py-2 flex items-center justify-between">
                <span>Order #{c.order_id.slice(0, 8)} — Collected <strong>${Number(c.amount).toFixed(2)}</strong></span>
                <span className={`px-2 py-0.5 rounded-full font-semibold ${
                  c.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                }`}>{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {collectionAssignments.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Shop Collection Assignments</h2>
          {collectionAssignments.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">Collection Batch #{a.id.slice(0, 8)}</p>
                  <p className="text-xs text-slate-500">Status: <strong>{a.status}</strong></p>
                </div>
                {a.status !== 'COMPLETED' && (
                  <Button size="sm" onClick={() => handleReturnCollectionToBranch(a.id)}>
                    Confirm Returned to Branch
                  </Button>
                )}
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(a.items || []).map((item) => (
                  <div key={item.item_id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-800">
                        Order #{item.order_id.slice(0, 8)} — {item.shop_name}
                      </p>
                      <p className="text-slate-500">{item.shop_location} ({item.shop_phone})</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{item.item_status}</span>
                      {item.item_status === 'PENDING' && (
                        <>
                          <Button size="sm" onClick={() => handleCollectionItem(item.item_id, 'COLLECTED')}>
                            Collected from Shop
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => handleCollectionItem(item.item_id, 'FAILED')}>
                            Failed
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {pickupAssignments.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Branch Pickup Assignments</h2>
          {pickupAssignments.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">Pickup Batch #{a.id.slice(0, 8)}</p>
                  <p className="text-xs text-slate-500">
                    Assigned {new Date(a.assigned_at).toLocaleString()} • Status: <strong>{a.status}</strong>
                  </p>
                </div>
                {a.status !== 'COMPLETED' && (
                  <Button size="sm" onClick={() => handleReturnToBranch(a.id)}>
                    Confirm Handover to Branch
                  </Button>
                )}
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(a.items || []).map((item) => (
                  <div key={item.item_id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-800">
                        Order #{item.order_id.slice(0, 8)} — {item.customer_name} ({item.customer_phone})
                      </p>
                      <p className="text-slate-500">{item.pickup_address}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{item.item_status}</span>
                      {item.item_status === 'PENDING' && (
                        <>
                          <Button size="sm" onClick={() => handlePickupItem(item.item_id, 'COLLECTED')}>
                            Mark Picked Up
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => handlePickupItem(item.item_id, 'FAILED')}>
                            Failed
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              filter === f.key
                ? 'bg-primary-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading your tasks...</div>
      ) : filteredTasks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No {filter === 'ALL' ? '' : filter.toLowerCase()} delivery tasks found.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <DeliveryTaskCard
              key={task.id}
              task={task}
              onStatusChange={handleStatusChange}
              updatingId={updatingId}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(cashModalItem)}
        onClose={() => setCashModalItem(null)}
        title="Confirm Delivery & Cash Collection"
      >
        {cashModalItem && (
          <form onSubmit={handleConfirmCashDelivery} className="space-y-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
              <p className="font-semibold text-slate-900 text-sm">
                Order #{cashModalItem.order_id.slice(0, 8)} — {cashModalItem.customer_name}
              </p>
              <p className="text-slate-600">{cashModalItem.delivery_address}</p>
              <p className="text-slate-700 pt-1">
                Expected Cash Amount:{' '}
                <strong className="text-primary-700 text-sm">
                  ${Number(cashModalItem.total_amount || 0).toFixed(2)}
                </strong>
              </p>
            </div>

            <Input
              label="Cash Collected ($)"
              type="number"
              step="0.01"
              min="0"
              required
              value={cashAmount}
              onChange={(e) => setCashAmount(e.target.value)}
            />

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Delivery Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={cashNotes}
                onChange={(e) => setCashNotes(e.target.value)}
                placeholder="e.g. Handed over to customer, exact cash received"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCashModalItem(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingCash}>
                {submittingCash ? 'Recording...' : 'Confirm Delivery & Record Cash'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
