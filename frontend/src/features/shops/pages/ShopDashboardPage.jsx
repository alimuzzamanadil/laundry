import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Phone, Store, CheckCircle2, AlertCircle } from 'lucide-react';
import { shopsApi } from '../api';
import { Button } from '../../../components/Button';

const ORDER_STATUSES = [
  'PLACED',
  'PICKED_UP',
  'IN_PROCESS',
  'WASHING',
  'IRONING',
  'READY_FOR_DELIVERY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export const ShopDashboardPage = () => {
  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [error, setError] = useState('');
  const [newService, setNewService] = useState({ name: '', unit_type: 'KG', price: '', turnaround: '24 hrs' });
  const [savingService, setSavingService] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const shopRes = await shopsApi.getMyShop();
      const myShop = shopRes.data;
      setShop(myShop);

      if (myShop?.status === 'APPROVED') {
        const ordersRes = await shopsApi.getMyShopOrders();
        setOrders(ordersRes.data || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleStatusChange = async (orderId, status) => {
    setUpdatingOrderId(orderId);
    setError('');
    try {
      await shopsApi.updateMyShopOrderStatus(orderId, { status });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading shop dashboard...</div>;
  }

  if (!shop) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
        <Store size={32} className="mx-auto text-primary-600" />
        <h1 className="text-xl font-bold text-slate-900">No Shop Registered Yet</h1>
        <p className="text-sm text-slate-500">
          Submit a shop registration request to get your laundry shop listed on FoldDash.
        </p>
        <Link to="/shops/register">
          <Button variant="primary">Register Your Shop</Button>
        </Link>
      </div>
    );
  }

  if (shop.status === 'PENDING') {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-amber-200 rounded-2xl p-8 space-y-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <Clock size={24} />
          </div>
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 mb-1">
              Pending Admin Approval
            </span>
            <h1 className="text-2xl font-bold text-slate-900">{shop.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              Your registration request has been sent to the platform administrator. Once approved, your shop will go live and your full Shop Owner Dashboard will unlock here.
            </p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
          <p className="flex items-center gap-1.5"><MapPin size={13} /> {shop.location}</p>
          <p className="flex items-center gap-1.5"><Phone size={13} /> {shop.phone}</p>
          <p>Services submitted: <strong>{shop.services?.length || 0}</strong></p>
        </div>
      </div>
    );
  }

  if (shop.status === 'REJECTED') {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-rose-200 rounded-2xl p-8 space-y-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
            <AlertCircle size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Registration Not Approved</h1>
            <p className="text-sm text-slate-600 mt-1">
              {shop.rejection_reason || 'Your shop registration request was declined by the administrator.'}
            </p>
          </div>
        </div>
        <Link to="/shops/register">
          <Button variant="primary">Submit Updated Application</Button>
        </Link>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status));
  const completedOrders = orders.filter((o) => o.status === 'DELIVERED');
  const totalRevenue = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{shop.name}</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              <CheckCircle2 size={12} /> Approved Partner
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {shop.location} • {shop.hours} • {shop.phone}
          </p>
        </div>
        <Link to={`/shops/${shop.id}`}>
          <Button variant="outline" size="sm">View Public Storefront →</Button>
        </Link>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Total Orders</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{orders.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Active Orders</p>
          <p className="text-2xl font-bold text-primary-600 mt-1">{activeOrders.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Completed</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{completedOrders.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Revenue</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">${totalRevenue.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Your Shop Services & Pricing</h2>
        <div className="flex flex-wrap gap-2">
          {(shop.services || []).map((srv) => (
            <span
              key={srv.service_id}
              className="inline-flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg"
            >
              <span>
                <strong>{srv.name}</strong> — ${Number(srv.price).toFixed(2)} / {srv.unit_type} ({srv.turnaround})
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await shopsApi.removeMyShopService(srv.service_id);
                    await loadDashboard();
                  } catch (err) {
                    setError(err.message);
                  }
                }}
                className="text-rose-500 hover:text-rose-700 font-bold"
                title="Remove service"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newService.name.trim() || newService.price === '') return;
            setSavingService(true);
            setError('');
            try {
              await shopsApi.upsertMyShopService({
                name: newService.name.trim(),
                unit_type: newService.unit_type,
                price: Number(newService.price),
                turnaround: newService.turnaround,
              });
              setNewService({ name: '', unit_type: 'KG', price: '', turnaround: '24 hrs' });
              await loadDashboard();
            } catch (err) {
              setError(err.message);
            } finally {
              setSavingService(false);
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100"
        >
          <input
            type="text"
            placeholder="Service name (e.g. Wash & Fold)"
            value={newService.name}
            onChange={(e) => setNewService({ ...newService, name: e.target.value })}
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
            required
          />
          <select
            value={newService.unit_type}
            onChange={(e) => setNewService({ ...newService, unit_type: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="KG">Per KG</option>
            <option value="PIECE">Per Piece</option>
            <option value="PAIR">Per Pair</option>
            <option value="ITEM">Per Item</option>
          </select>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="Price ($)"
            value={newService.price}
            onChange={(e) => setNewService({ ...newService, price: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
            required
          />
          <Button type="submit" size="sm" disabled={savingService}>
            {savingService ? 'Saving...' : 'Add / Update'}
          </Button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Incoming Shop Orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No orders placed at your shop yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Pickup Address</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                      #{order.id.slice(0, 8)}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{order.customer_name}</p>
                      <p className="text-xs text-slate-500">{order.customer_phone || order.customer_email}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{order.pickup_address}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      ${parseFloat(order.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-semibold">{order.status}</span>
                        {order.status === 'SENT_TO_SHOP' && (
                          <>
                            <Button
                              size="sm"
                              disabled={updatingOrderId === order.id}
                              onClick={async () => {
                                setUpdatingOrderId(order.id);
                                try {
                                  await shopsApi.respondToHandover(order.id, { action: 'ACCEPT' });
                                  await loadDashboard();
                                } catch (err) {
                                  setError(err.message);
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
                                  await loadDashboard();
                                } catch (err) {
                                  setError(err.message);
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
                                await loadDashboard();
                              } catch (err) {
                                setError(err.message);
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
                                await loadDashboard();
                              } catch (err) {
                                setError(err.message);
                              } finally {
                                setUpdatingOrderId(null);
                              }
                            }}
                          >
                            Mark Ready for Collection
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
      </div>
    </div>
  );
};
