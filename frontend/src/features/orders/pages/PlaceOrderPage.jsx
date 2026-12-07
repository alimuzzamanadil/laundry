import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Store } from 'lucide-react';
import { ordersApi } from '../api';
import { OrderForm } from '../components/OrderForm';

export const PlaceOrderPage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const selectedShop = location.state?.shop || null;
  const preselectedService = location.state?.preselectedService || null;

  const handleCreateOrder = async (orderData) => {
    setLoading(true);
    setError('');
    try {
      const res = await ordersApi.createOrder(orderData);
      navigate(`/orders/${res.data.id}`, {
        state: {
          justPlaced: true,
          estimatedPickupWindow: res.estimated_pickup_window || '9:00 AM - 12:00 PM',
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Book Laundry Pickup</h1>
        <p className="text-sm text-slate-500 mt-1">
          Select one laundry shop, pin your pickup location for automatic branch routing, and pay cash upon final delivery.
        </p>
      </div>

      {selectedShop && (
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 flex items-start gap-3">
          <div className="p-2 bg-white rounded-lg text-primary-600 border border-primary-100 shrink-0">
            <Store size={18} />
          </div>
          <div className="text-sm">
            <p className="font-bold text-slate-900">Booking with {selectedShop.name}</p>
            <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
              <MapPin size={12} /> {selectedShop.location} • Avg. turnaround {selectedShop.turnaround}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      <OrderForm
        onSubmit={handleCreateOrder}
        loading={loading}
        initialShop={selectedShop}
        preselectedService={preselectedService}
      />
    </div>
  );
};
