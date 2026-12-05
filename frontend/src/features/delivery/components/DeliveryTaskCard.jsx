import React, { useState } from 'react';
import { MapPin, Phone, User, Package, Truck } from 'lucide-react';
import { Button } from '../../../components/Button';

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800',
  IN_PROGRESS: 'bg-sky-100 text-sky-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  FAILED: 'bg-rose-100 text-rose-800',
};

export const DeliveryTaskCard = ({ task, onStatusChange, updatingId }) => {
  const [note, setNote] = useState('');
  const isBusy = updatingId === task.id;
  const isPickup = task.task_type === 'PICKUP';
  const address = isPickup ? task.pickup_address : task.delivery_address;
  const isFinished = task.status === 'COMPLETED' || task.status === 'FAILED';

  const handleAction = (nextStatus) => {
    onStatusChange(task.id, {
      status: nextStatus,
      notes: note.trim() || undefined,
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg ${isPickup ? 'bg-indigo-50 text-indigo-600' : 'bg-teal-50 text-teal-600'}`}>
            {isPickup ? <Package size={18} /> : <Truck size={18} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                {isPickup ? 'Pickup Task' : 'Delivery Task'}
              </span>
              <span className="text-xs font-mono text-slate-400">
                #{task.order_id?.slice(0, 8)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Order Status: <span className="font-semibold text-slate-700">{task.order_status}</span>
            </p>
          </div>
        </div>

        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[task.status] || 'bg-slate-100 text-slate-700'}`}>
          {task.status.replace('_', ' ')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600 bg-slate-50 rounded-lg p-3.5">
        <div className="flex items-center gap-2">
          <User size={15} className="text-slate-400 shrink-0" />
          <span className="font-medium text-slate-800">{task.customer_name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone size={15} className="text-slate-400 shrink-0" />
          <span>{task.customer_phone || 'No phone provided'}</span>
        </div>
        <div className="flex items-start gap-2 sm:col-span-2">
          <MapPin size={15} className="text-slate-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-slate-700">{isPickup ? 'Pickup:' : 'Delivery:'}</strong> {address}
          </span>
        </div>
      </div>

      {task.notes && (
        <p className="text-xs text-slate-600 bg-amber-50/60 border border-amber-100 rounded-lg px-3 py-2">
          <strong className="text-slate-700">Instructions:</strong> {task.notes}
        </p>
      )}

      {!isFinished && (
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional delivery note (e.g., Left at front desk)..."
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <div className="flex flex-wrap gap-2">
            {task.status === 'PENDING' && (
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => handleAction('IN_PROGRESS')}
              >
                {isBusy ? 'Updating...' : 'Start Task'}
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              disabled={isBusy}
              onClick={() => handleAction('COMPLETED')}
            >
              {isBusy ? 'Updating...' : isPickup ? 'Mark Picked Up' : 'Mark Delivered'}
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={isBusy}
              onClick={() => handleAction('FAILED')}
            >
              Mark Failed
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
