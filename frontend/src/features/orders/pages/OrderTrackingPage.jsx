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

  const [damageForm, setDamageForm] = useState({
    contact_phone: '',
    contact_email: '',
    severity: 'MINOR',
    description: '',
  });
  const [submittingDamage, setSubmittingDamage] = useState(false);
  const [damageError, setDamageError] = useState('');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifyingDamage, setVerifyingDamage] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    ordersApi.getOrderById(id)
      .then((res) => {
        setOrder(res.data);
        setDamageForm((prev) => ({
          ...prev,
          contact_phone: prev.contact_phone || res.data?.customer_phone || user?.phone || '',
          contact_email: prev.contact_email || res.data?.customer_email || user?.email || '',
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, user?.email, user?.phone]);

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

      {order.status === 'DELIVERED' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900">Report Damaged Clothes / Quality Issue</h3>
            {order.damage_report && (
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                order.damage_report.status === 'CUSTOMER_VERIFIED'
                  ? 'bg-emerald-100 text-emerald-700'
                  : order.damage_report.status === 'DISPUTED'
                    ? 'bg-rose-100 text-rose-700'
                    : order.damage_report.status === 'MANAGER_RESPONDED'
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-amber-100 text-amber-800'
              }`}>
                {order.damage_report.status.replace(/_/g, ' ')}
              </span>
            )}
          </div>

          {damageError && <p className="text-xs text-rose-600">{damageError}</p>}

          {order.damage_report ? (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                <p>
                  <strong>Severity:</strong> {order.damage_report.severity} •{' '}
                  <strong>Contact:</strong> {order.damage_report.contact_phone} / {order.damage_report.contact_email}
                </p>
                <p className="text-slate-700">
                  <strong>Your Report:</strong> {order.damage_report.description}
                </p>
              </div>

              {order.damage_report.manager_feedback ? (
                <div className="rounded-lg bg-primary-50/50 border border-primary-200 p-4 space-y-2">
                  <p className="font-semibold text-slate-900">
                    Branch Manager Feedback {order.damage_report.responded_by_name ? `(${order.damage_report.responded_by_name})` : ''}
                  </p>
                  <p className="text-slate-700">{order.damage_report.manager_feedback}</p>
                  {Number(order.damage_report.refund_amount || 0) > 0 && (
                    <p className="text-emerald-800 font-semibold">
                      Refund Issued: ${Number(order.damage_report.refund_amount).toFixed(2)} ({order.damage_report.refund_status})
                    </p>
                  )}

                  {order.damage_report.status === 'MANAGER_RESPONDED' && user?.role === 'CUSTOMER' && (
                    <div className="pt-2 border-t border-primary-200 space-y-2">
                      <input
                        type="text"
                        value={verifyNotes}
                        onChange={(e) => setVerifyNotes(e.target.value)}
                        placeholder="Optional verification or dispute notes..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={verifyingDamage}
                          onClick={async () => {
                            setVerifyingDamage(true);
                            setDamageError('');
                            try {
                              await ordersApi.verifyDamageReport(order.damage_report.id, {
                                verified: true,
                                customer_verification_notes: verifyNotes.trim() || undefined,
                              });
                              const refreshed = await ordersApi.getOrderById(id);
                              setOrder(refreshed.data);
                            } catch (err) {
                              setDamageError(err.message);
                            } finally {
                              setVerifyingDamage(false);
                            }
                          }}
                        >
                          Verify Feedback &amp; Resolution
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={verifyingDamage}
                          onClick={async () => {
                            setVerifyingDamage(true);
                            setDamageError('');
                            try {
                              await ordersApi.verifyDamageReport(order.damage_report.id, {
                                verified: false,
                                customer_verification_notes: verifyNotes.trim() || 'Disputed by customer',
                              });
                              const refreshed = await ordersApi.getOrderById(id);
                              setOrder(refreshed.data);
                            } catch (err) {
                              setDamageError(err.message);
                            } finally {
                              setVerifyingDamage(false);
                            }
                          }}
                        >
                          Dispute Resolution
                        </Button>
                      </div>
                    </div>
                  )}

                  {order.damage_report.status === 'CUSTOMER_VERIFIED' && (
                    <p className="text-emerald-700 font-semibold">
                      ✓ You verified this resolution on {new Date(order.damage_report.verified_at).toLocaleDateString()}.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-slate-500">
                  Sent to <strong>{order.branch_name || 'your branch'}</strong> manager. You will be notified once they respond.
                </p>
              )}
            </div>
          ) : user?.role === 'CUSTOMER' ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setDamageError('');
                setSubmittingDamage(true);
                try {
                  await ordersApi.reportDamage({
                    order_id: order.id,
                    ...damageForm,
                  });
                  const refreshed = await ordersApi.getOrderById(id);
                  setOrder(refreshed.data);
                } catch (err) {
                  setDamageError(err.message);
                } finally {
                  setSubmittingDamage(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <p className="text-slate-500">
                Received damaged clothes? Report directly to the <strong>{order.branch_name || 'Branch'}</strong> manager with your contact details.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Contact Phone"
                  value={damageForm.contact_phone}
                  onChange={(e) => setDamageForm({ ...damageForm, contact_phone: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  type="email"
                  required
                  placeholder="Contact Email"
                  value={damageForm.contact_email}
                  onChange={(e) => setDamageForm({ ...damageForm, contact_email: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <select
                  value={damageForm.severity}
                  onChange={(e) => setDamageForm({ ...damageForm, severity: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="MINOR">Minor Damage</option>
                  <option value="MODERATE">Moderate Damage</option>
                  <option value="SEVERE">Severe Damage (Refund Eligible)</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={10}
                value={damageForm.description}
                onChange={(e) => setDamageForm({ ...damageForm, description: e.target.value })}
                placeholder="Describe which garment(s) were damaged and the issue..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
              />
              <Button type="submit" size="sm" variant="danger" disabled={submittingDamage}>
                {submittingDamage ? 'Sending Report...' : 'Submit Damage Report to Branch Manager'}
              </Button>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
};
