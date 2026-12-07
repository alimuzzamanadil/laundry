import React, { useState } from 'react';
import { shopsApi } from '../api';
import { Button } from '../../../components/Button';
import { Modal } from '../../../components/Modal';

export const ShopOrdersSection = ({ orders, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [shopNotes, setShopNotes] = useState('');
  const [issueText, setIssueText] = useState('');
  const [error, setError] = useState('');

  const filtered = orders.filter((o) => {
    if (statusFilter && o.status !== statusFilter) return false;
    if (dateFilter) {
      const pDay = o.pickup_date ? o.pickup_date.slice(0, 10) : '';
      const dDay = o.delivery_date ? o.delivery_date.slice(0, 10) : '';
      if (pDay !== dateFilter && dDay !== dateFilter) return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!o.id.toLowerCase().includes(q) && !(o.customer_name || '').toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const openDetail = (order) => {
    setSelectedOrder(order);
    setShopNotes(order.shop_notes || '');
    setIssueText(order.issue_reported || '');
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setError('');
    try {
      await shopsApi.updateMyOrderNotes(selectedOrder.id, {
        shop_notes: shopNotes,
        issue_reported: issueText,
      });
      setSelectedOrder(null);
      await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">Shop Orders ({filtered.length})</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Search order ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          >
            <option value="">All Statuses</option>
            {['PENDING_PICKUP', 'SENT_TO_SHOP', 'SHOP_ACCEPTED', 'PROCESSING', 'READY_FOR_COLLECTION', 'DELIVERED'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{error}</div>}

      {filtered.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">No matching shop orders.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer &amp; Branch</th>
                <th className="py-3 pr-4">Deadline</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3">Status &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((order) => (
                <tr key={order.id}>
                  <td className="py-3 pr-4 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => openDetail(order)}
                      className="text-primary-600 font-semibold hover:underline"
                    >
                      #{order.id.slice(0, 8)}
                    </button>
                    {order.issue_reported && (
                      <span className="block text-[10px] text-rose-600 font-sans font-semibold">Issue Reported</span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-slate-900">{order.customer_name}</p>
                    <p className="text-xs text-slate-500">Branch: {order.branch_name || 'Assigned'}</p>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600">
                    {order.delivery_date ? new Date(order.delivery_date).toLocaleDateString() : 'Standard'}
                  </td>
                  <td className="py-3 pr-4 font-semibold">${parseFloat(order.total_amount).toFixed(2)}</td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-semibold">{order.status}</span>
                      <Button size="sm" variant="outline" onClick={() => openDetail(order)}>
                        Details
                      </Button>
                      {order.status === 'SENT_TO_SHOP' && (
                        <>
                          <Button
                            size="sm"
                            disabled={updatingOrderId === order.id}
                            onClick={async () => {
                              setUpdatingOrderId(order.id);
                              try {
                                await shopsApi.respondToHandover(order.id, { action: 'ACCEPT' });
                                await onRefresh();
                              } finally {
                                setUpdatingOrderId(null);
                              }
                            }}
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={updatingOrderId === order.id}
                            onClick={async () => {
                              const reason = window.prompt('Rejection reason:');
                              if (!reason) return;
                              setUpdatingOrderId(order.id);
                              try {
                                await shopsApi.respondToHandover(order.id, { action: 'REJECT', reason });
                                await onRefresh();
                              } finally {
                                setUpdatingOrderId(null);
                              }
                            }}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {order.status === 'SHOP_ACCEPTED' && (
                        <Button
                          size="sm"
                          disabled={updatingOrderId === order.id}
                          onClick={async () => {
                            setUpdatingOrderId(order.id);
                            try {
                              await shopsApi.updateProcessingProgress(order.id, { status: 'PROCESSING' });
                              await onRefresh();
                            } finally {
                              setUpdatingOrderId(null);
                            }
                          }}
                        >
                          Start Processing
                        </Button>
                      )}
                      {order.status === 'PROCESSING' && (
                        <Button
                          size="sm"
                          disabled={updatingOrderId === order.id}
                          onClick={async () => {
                            setUpdatingOrderId(order.id);
                            try {
                              await shopsApi.updateProcessingProgress(order.id, { status: 'READY_FOR_COLLECTION' });
                              await onRefresh();
                            } finally {
                              setUpdatingOrderId(null);
                            }
                          }}
                        >
                          Complete &amp; Notify Branch
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.id.slice(0, 8)} Details` : 'Order Details'}
      >
        {selectedOrder && (
          <form onSubmit={handleSaveNotes} className="space-y-4 text-xs">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1">
              <p><strong>Customer:</strong> {selectedOrder.customer_name} ({selectedOrder.customer_phone})</p>
              <p><strong>Branch:</strong> {selectedOrder.branch_name || 'N/A'} ({selectedOrder.branch_phone || ''})</p>
              <p><strong>Delivery Deadline:</strong> {selectedOrder.delivery_date ? new Date(selectedOrder.delivery_date).toLocaleDateString() : 'N/A'}</p>
            </div>

            <div>
              <p className="font-semibold text-slate-700 mb-1">Services &amp; Quantities</p>
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg px-3">
                {(selectedOrder.items || []).map((it) => (
                  <li key={it.service_id} className="py-2 flex justify-between">
                    <span>{it.name} ({it.quantity} {it.unit_type})</span>
                    <strong>${Number(it.subtotal).toFixed(2)}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Internal Shop Notes</label>
              <textarea
                rows={2}
                value={shopNotes}
                onChange={(e) => setShopNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-rose-700 mb-1">Report Issue to Branch Manager</label>
              <textarea
                rows={2}
                value={issueText}
                onChange={(e) => setIssueText(e.target.value)}
                placeholder="Optional: missing garment, stain warning, delay..."
                className="w-full rounded-lg border border-rose-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setSelectedOrder(null)}>Close</Button>
              <Button type="submit" size="sm">Save Notes / Issue</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
