import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../api';
import { OrderCard } from '../components/OrderCard';
import { Button } from '../../../components/Button';

const ORDER_CATEGORIES = [
  {
    key: 'ALL',
    label: 'All Orders',
    statuses: null,
  },
  {
    key: 'AWAITING_PICKUP',
    label: 'Awaiting Pickup',
    statuses: ['PLACED', 'PENDING_BRANCH_ASSIGNMENT', 'PENDING_PICKUP', 'PICKUP_ASSIGNED'],
  },
  {
    key: 'AT_BRANCH',
    label: 'Picked Up & At Branch',
    statuses: ['PICKED_UP', 'RECEIVED_AT_BRANCH'],
  },
  {
    key: 'AT_SHOP',
    label: 'At Laundry Shop',
    statuses: ['SENT_TO_SHOP', 'SHOP_ACCEPTED', 'IN_PROCESS', 'WASHING', 'IRONING', 'PROCESSING', 'READY_FOR_COLLECTION'],
  },
  {
    key: 'OUT_FOR_DELIVERY',
    label: 'Returning / Delivery',
    statuses: [
      'COLLECTION_ASSIGNED',
      'COLLECTED_FROM_SHOP',
      'RECEIVED_AT_BRANCH_AFTER_SERVICE',
      'READY_FOR_DELIVERY',
      'DELIVERY_ASSIGNED',
      'OUT_FOR_DELIVERY',
    ],
  },
  {
    key: 'DELIVERED',
    label: 'Delivered',
    statuses: ['DELIVERED'],
  },
  {
    key: 'CANCELLED',
    label: 'Cancelled',
    statuses: ['CANCELLED'],
  },
];

export const OrderHistoryPage = () => {
  const [orders, setOrders] = useState([]);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersApi
      .getMyOrders()
      .then((res) => setOrders(res.data || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const getCategoryCount = (cat) => {
    if (!cat.statuses) return orders.length;
    return orders.filter((o) => cat.statuses.includes(o.status)).length;
  };

  const currentCategory = ORDER_CATEGORIES.find((c) => c.key === activeCategory) || ORDER_CATEGORIES[0];
  const filteredOrders = currentCategory.statuses
    ? orders.filter((o) => currentCategory.statuses.includes(o.status))
    : orders;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track and review your laundry requests by stage
          </p>
        </div>
        <Link to="/orders/new">
          <Button variant="primary" size="md">Book New Pickup</Button>
        </Link>
      </div>

      {!loading && orders.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {ORDER_CATEGORIES.map((cat) => {
            const count = getCategoryCount(cat);
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading your orders...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-slate-600 font-medium mb-4">You have no active or past orders yet.</p>
          <Link to="/orders/new">
            <Button variant="primary">Schedule your first order</Button>
          </Link>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No orders in <strong>{currentCategory.label}</strong> right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
};
