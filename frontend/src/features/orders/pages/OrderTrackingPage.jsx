import React, { useEffect, useState } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Star } from 'lucide-react';
import { ordersApi } from '../api';
import { shopsApi } from '../../shops/api';
import { useAuth } from '../../../hooks/useAuth';
import { StatusTimeline } from '../components/StatusTimeline';
import { Button } from '../../../components/Button';

export const OrderTrackingPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const justPlaced = Boolean(location.state?.justPlaced);
  const estimatedPickupWindow = location.state?.estimatedPickupWindow || null;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    ordersApi.getOrderById(id)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await ordersApi.cancelOrder(id);
      const refreshed = await ordersApi.getOrderById(id);
      setOrder(refreshed.data);
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <p className="text-sm text-slate-500">Loading order status...</p>;
  if (error || !order) return <p className="text-sm text-rose-600">{error || 'Order not found'}</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <button onClick={() => navigate('/orders')} className="text-xs text-primary-600 font-medium hover:underline mb-1">
            ← Back to Orders
          </button>
          <h1 className="text-2xl font-bold text-slate-900">Order #{order.id.slice(0, 8)}</h1>
        </div>
        {['PLACED', 'PENDING_PICKUP'].includes(order.status) && (
          <Button variant="danger" size="sm" onClick={handleCancel}>
            Cancel Order
          </Button>
        )}
      </div>

      {justPlaced && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3 text-sm text-emerald-900">
          <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Order Confirmed!</p>
            <p className="text-xs text-emerald-800 mt-0.5">
              Your order has been routed to <strong>{order.branch_name || 'your local branch'}</strong>.
              {estimatedPickupWindow && (
                <> Estimated pickup window: <strong>{estimatedPickupWindow}</strong>.</>
              )}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Live Status Progress</h2>
        <StatusTimeline currentStatus={order.status} timeline={order.timeline} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-semibold text-slate-900 border-b pb-2 mb-3">Order Items</h3>
          <ul className="divide-y divide-slate-100 text-sm">
            {order.items?.map((item) => (
              <li key={item.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-medium text-slate-800">{item.service_name}</p>
                  <p className="text-xs text-slate-400">{item.quantity} {item.unit_type} @ ${item.unit_price}</p>
                </div>
                <span className="font-semibold text-slate-800">${parseFloat(item.subtotal).toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-slate-200 flex justify-between font-bold text-base mt-2">
            <span>Total:</span>
            <span className="text-primary-600">${parseFloat(order.total_amount).toFixed(2)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm space-y-3">
          <h3 className="font-semibold text-slate-900 border-b pb-2 mb-3">Logistics & Payment</h3>
          {order.shop_name && <p><strong>Laundry Shop:</strong> {order.shop_name}</p>}
          {order.branch_name && <p><strong>Assigned Branch:</strong> {order.branch_name}</p>}
          <p><strong>Pickup Address:</strong> {order.pickup_address}</p>
          <p><strong>Delivery Address:</strong> {order.delivery_address}</p>
          <p><strong>Scheduled Pickup:</strong> {new Date(order.pickup_date).toLocaleString()}</p>
          {order.distance_km != null && (
            <p>
              <strong>Distance &amp; Delivery Fee:</strong> {Number(order.distance_km).toFixed(2)} km (${Number(order.delivery_fee || 0).toFixed(2)})
            </p>
          )}
          <p>
            <strong>Payment:</strong> Cash on Delivery ({order.payment_status || 'UNPAID'})
          </p>
          {order.notes && <p><strong>Notes:</strong> {order.notes}</p>}
        </div>
      </div>

      {order.status === 'DELIVERED' && order.shop_id && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-semibold text-slate-900">
            {order.review ? 'Your Shop Review' : `Rate & Review ${order.shop_name || 'Laundry Shop'}`}
          </h3>

          {order.review ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    size={16}
                    className={n <= order.review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}
                  />
                ))}
                <span className="ml-2 text-xs text-slate-500">
                  Submitted {new Date(order.review.created_at).toLocaleDateString()}
                </span>
              </div>
              {order.review.comment && <p className="text-slate-600">{order.review.comment}</p>}
            </div>
          ) : user?.role === 'CUSTOMER' ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReviewError('');
                setSubmittingReview(true);
                try {
                  await shopsApi.submitReview(order.shop_id, {
                    order_id: order.id,
                    rating,
                    comment: comment.trim() || undefined,
                  });
                  const refreshed = await ordersApi.getOrderById(id);
                  setOrder(refreshed.data);
                } catch (err) {
                  setReviewError(err.message);
                } finally {
                  setSubmittingReview(false);
                }
              }}
              className="space-y-3"
            >
              {reviewError && <p className="text-xs text-rose-600">{reviewError}</p>}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-600 mr-1">Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-0.5 focus:outline-none"
                    aria-label={`Rate ${n} stars`}
                  >
                    <Star
                      size={20}
                      className={n <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with wash quality, care, and turnaround..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </Button>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
};
