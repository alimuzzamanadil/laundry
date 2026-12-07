import React from 'react';
import { Link } from 'react-router-dom';

const STATUS_BADGE = {
  PLACED: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_BRANCH_ASSIGNMENT: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_PICKUP: 'bg-amber-50 text-amber-700 border-amber-200',
  PICKUP_ASSIGNED: 'bg-sky-50 text-sky-700 border-sky-200',
  PICKED_UP: 'bg-blue-50 text-blue-700 border-blue-200',
  RECEIVED_AT_BRANCH: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  SENT_TO_SHOP: 'bg-violet-50 text-violet-700 border-violet-200',
  SHOP_ACCEPTED: 'bg-violet-50 text-violet-700 border-violet-200',
  PROCESSING: 'bg-purple-50 text-purple-700 border-purple-200',
  WASHING: 'bg-purple-50 text-purple-700 border-purple-200',
  IRONING: 'bg-purple-50 text-purple-700 border-purple-200',
  READY_FOR_COLLECTION: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  COLLECTION_ASSIGNED: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  COLLECTED_FROM_SHOP: 'bg-teal-50 text-teal-700 border-teal-200',
  RECEIVED_AT_BRANCH_AFTER_SERVICE: 'bg-teal-50 text-teal-700 border-teal-200',
  READY_FOR_DELIVERY: 'bg-sky-50 text-sky-700 border-sky-200',
  DELIVERY_ASSIGNED: 'bg-sky-50 text-sky-700 border-sky-200',
  OUT_FOR_DELIVERY: 'bg-blue-50 text-blue-700 border-blue-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const OrderCard = ({ order }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-primary-300 transition-colors flex flex-col justify-between h-full">
      <div>
        <div className="flex justify-between items-start gap-2 mb-3">
          <div>
            <span className="text-xs text-slate-400 font-mono">#{order.id.slice(0, 8)}</span>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {order.shop_name || 'Laundry Order'}
            </p>
            <p className="text-xs text-slate-500">
              Pickup: {new Date(order.pickup_date).toLocaleDateString()}
            </p>
          </div>
          <span
            className={`text-[11px] px-2.5 py-1 rounded-full border font-semibold shrink-0 ${
              STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {order.status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="text-xs text-slate-600 space-y-1.5 mb-4">
          {order.branch_name && (
            <p>
              <strong>Branch:</strong> {order.branch_name}
            </p>
          )}
          <p className="line-clamp-2" title={order.pickup_address}>
            <strong>Address:</strong> {order.pickup_address}
          </p>
          <div className="flex items-center justify-between pt-1">
            <span>
              <strong>Total:</strong> ${parseFloat(order.total_amount).toFixed(2)}
            </span>
            {order.payment_status && (
              <span className="text-[11px] font-semibold text-slate-500">
                {order.payment_status}
              </span>
            )}
          </div>
        </div>
      </div>

      <Link
        to={`/orders/${order.id}`}
        className="block text-center text-xs font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 py-2.5 rounded-lg mt-auto"
      >
        Track Order &amp; View Details →
      </Link>
    </div>
  );
};
