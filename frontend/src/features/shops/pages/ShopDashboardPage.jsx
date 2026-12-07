import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Phone, Store, CheckCircle2, AlertCircle, Star } from 'lucide-react';
import { shopsApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';
import { ShopAvailabilitySection } from '../components/ShopAvailabilitySection';
import { ShopCapacitySection } from '../components/ShopCapacitySection';
import { ShopOrdersSection } from '../components/ShopOrdersSection';

const DASHBOARD_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'orders', label: 'Orders' },
  { key: 'services', label: 'Services & Pricing' },
  { key: 'availability', label: 'Availability & Calendar' },
  { key: 'capacity', label: 'Capacity Management' },
  { key: 'earnings', label: 'Earnings & Payouts' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'settings', label: 'Shop Settings' },
];

export const ShopDashboardPage = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newService, setNewService] = useState({
    name: '',
    unit_type: 'KG',
    price: '',
    min_quantity: '1',
    processing_hours: '24',
    daily_capacity: '',
    is_temporarily_unavailable: false,
  });
  const [savingService, setSavingService] = useState(false);

  const [settingsForm, setSettingsForm] = useState({
    name: '',
    tagline: '',
    location: '',
    area: '',
    phone: '',
    hours: '',
    turnaround: '',
    delivery_fee: '0',
    latitude: 23.8103,
    longitude: 90.4125,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const shopRes = await shopsApi.getMyShop();
      const myShop = shopRes.data;
      setShop(myShop);

      if (myShop) {
        setSettingsForm({
          name: myShop.name || '',
          tagline: myShop.tagline || '',
          location: myShop.location || '',
          area: myShop.area || '',
          phone: myShop.phone || '',
          hours: myShop.hours || '',
          turnaround: myShop.turnaround || '',
          delivery_fee: String(myShop.delivery_fee ?? 0),
          latitude: Number(myShop.latitude ?? 23.8103),
          longitude: Number(myShop.longitude ?? 90.4125),
        });
      }

      if (myShop?.status === 'APPROVED') {
        const [ordersRes, analyticsRes, reviewsRes] = await Promise.all([
          shopsApi.getMyShopOrders(),
          shopsApi.getAnalytics().catch(() => ({ data: null })),
          shopsApi.getShopReviews(myShop.id).catch(() => ({ data: [] })),
        ]);
        setOrders(ordersRes.data || []);
        setAnalytics(analyticsRes.data);
        setReviews(reviewsRes.data || []);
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
              Your registration request has been sent to the platform administrator. Once approved, your full Shop Owner Dashboard will unlock here.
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
      {/* Shop Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{shop.name}</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              <CheckCircle2 size={12} /> Approved Partner
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              shop.accepting_orders !== false ? 'bg-primary-50 text-primary-700' : 'bg-amber-100 text-amber-800'
            }`}>
              {shop.accepting_orders !== false ? 'Accepting Orders' : 'Orders Paused'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {shop.location} • {shop.hours} • {shop.phone}
            {shop.branch_name ? ` • Branch: ${shop.branch_name}` : ''}
          </p>
        </div>
        <Link to={`/shops/${shop.id}`}>
          <Button variant="outline" size="sm">View Public Storefront →</Button>
        </Link>
      </div>

      {/* 8-Section Dashboard Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {DASHBOARD_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setError('');
              setSuccess('');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === tab.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">{error}</div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-lg">{success}</div>}

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 font-medium">Total Orders</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{analytics?.total_orders ?? orders.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 font-medium">Active Orders</p>
              <p className="text-2xl font-bold text-primary-600 mt-1">{analytics?.active_orders ?? activeOrders.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 font-medium">Completed</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{analytics?.completed_orders ?? completedOrders.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 font-medium">Total Revenue</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">${(analytics?.total_revenue ?? totalRevenue).toFixed(2)}</p>
            </div>
          </div>

          {analytics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500 font-medium">Avg Order Value</p>
                <p className="text-xl font-bold text-slate-900 mt-1">${analytics.average_order_value.toFixed(2)}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500 font-medium">On-Time Completion</p>
                <p className="text-xl font-bold text-emerald-600 mt-1">{analytics.on_time_completion_rate}%</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500 font-medium">Avg Processing Time</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{analytics.avg_processing_hours.toFixed(1)} hrs</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500 font-medium">Cancellation / Issue Rate</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {analytics.cancellation_rate}% / {analytics.issue_rate}%
                </p>
              </div>
            </div>
          )}

          <ShopOrdersSection orders={orders} onRefresh={loadDashboard} />
        </div>
      )}

      {/* 2. ORDERS */}
      {activeTab === 'orders' && <ShopOrdersSection orders={orders} onRefresh={loadDashboard} />}

      {/* 3. SERVICES & PRICING */}
      {activeTab === 'services' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-slate-900">Services, Pricing &amp; Processing Rules</h2>
          <div className="divide-y divide-slate-100">
            {(shop.services || []).map((srv) => (
              <div key={srv.service_id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {srv.name}
                    {srv.is_temporarily_unavailable && (
                      <span className="ml-2 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">Paused</span>
                    )}
                  </p>
                  <p className="text-slate-500">
                    ${Number(srv.price).toFixed(2)} / {srv.unit_type} • Min qty: {srv.min_quantity ?? 1} •
                    Duration: {srv.processing_hours ?? 24}h • Daily cap: {srv.daily_capacity ?? 'Unlimited'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await shopsApi.upsertMyShopService({
                        service_id: srv.service_id,
                        price: srv.price,
                        turnaround: srv.turnaround,
                        min_quantity: srv.min_quantity ?? 1,
                        processing_hours: srv.processing_hours ?? 24,
                        daily_capacity: srv.daily_capacity ?? null,
                        is_temporarily_unavailable: !srv.is_temporarily_unavailable,
                      });
                      await loadDashboard();
                    }}
                  >
                    {srv.is_temporarily_unavailable ? 'Resume Service' : 'Pause Service'}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      await shopsApi.removeMyShopService(srv.service_id);
                      await loadDashboard();
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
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
                  min_quantity: Number(newService.min_quantity || 1),
                  processing_hours: Number(newService.processing_hours || 24),
                  daily_capacity: newService.daily_capacity ? Number(newService.daily_capacity) : null,
                  turnaround: `${newService.processing_hours || 24} hrs`,
                  is_temporarily_unavailable: newService.is_temporarily_unavailable,
                });
                setNewService({
                  name: '',
                  unit_type: 'KG',
                  price: '',
                  min_quantity: '1',
                  processing_hours: '24',
                  daily_capacity: '',
                  is_temporarily_unavailable: false,
                });
                setSuccess('Service saved.');
                await loadDashboard();
              } catch (err) {
                setError(err.message);
              } finally {
                setSavingService(false);
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-6 gap-3 pt-4 border-t border-slate-100"
          >
            <input
              type="text"
              placeholder="Service name"
              value={newService.name}
              onChange={(e) => setNewService({ ...newService, name: e.target.value })}
              className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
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
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              required
            />
            <input
              type="number"
              min="1"
              placeholder="Hours (24)"
              value={newService.processing_hours}
              onChange={(e) => setNewService({ ...newService, processing_hours: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <Button type="submit" size="sm" disabled={savingService}>
              {savingService ? 'Saving...' : 'Add / Update'}
            </Button>
          </form>
        </div>
      )}

      {/* 4. AVAILABILITY & CALENDAR */}
      {activeTab === 'availability' && (
        <ShopAvailabilitySection shop={shop} onRefreshShop={loadDashboard} />
      )}

      {/* 5. CAPACITY MANAGEMENT */}
      {activeTab === 'capacity' && <ShopCapacitySection />}

      {/* 6. EARNINGS & PAYOUTS */}
      {activeTab === 'earnings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Daily Revenue (Asia/Dhaka)</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">${(analytics?.daily_revenue ?? 0).toFixed(2)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Weekly Revenue (7d)</p>
              <p className="text-2xl font-bold text-primary-600 mt-1">${(analytics?.weekly_revenue ?? 0).toFixed(2)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Monthly Revenue (30d)</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">${(analytics?.monthly_revenue ?? 0).toFixed(2)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Lifetime Revenue</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">${totalRevenue.toFixed(2)}</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Completed Orders Ledger ({completedOrders.length})</h2>
            {completedOrders.length === 0 ? (
              <p className="text-sm text-slate-500">No completed orders yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {completedOrders.map((o) => (
                  <div key={o.id} className="py-2.5 flex justify-between">
                    <span>#{o.id.slice(0, 8)} — {o.customer_name}</span>
                    <strong>${Number(o.total_amount).toFixed(2)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Customer Reviews ({reviews.length})</h2>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
              <Star size={15} className="text-amber-400 fill-amber-400" />
              {Number(shop.rating ?? 5).toFixed(1)} average
            </span>
          </div>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No customer reviews yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reviews.map((rev) => (
                <div key={rev.id} className="py-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <strong className="text-slate-900">{rev.customer_name}</strong>
                    <span className="text-slate-400">{new Date(rev.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-amber-500 font-bold">{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</p>
                  {rev.comment && <p className="text-sm text-slate-600">{rev.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. SHOP SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingSettings(true);
            setError('');
            setSuccess('');
            try {
              await shopsApi.updateMyShop({
                ...settingsForm,
                delivery_fee: Number(settingsForm.delivery_fee || 0),
              });
              setSuccess('Shop settings updated.');
              await loadDashboard();
            } catch (err) {
              setError(err.message);
            } finally {
              setSavingSettings(false);
            }
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">Shop Profile &amp; Location Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Shop Name" value={settingsForm.name} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} required />
            <Input label="Tagline" value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} />
            <Input label="Address / Location" value={settingsForm.location} onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })} required />
            <Input label="Area" value={settingsForm.area} onChange={(e) => setSettingsForm({ ...settingsForm, area: e.target.value })} />
            <Input label="Phone" value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} required />
            <Input label="Operating Hours Label" value={settingsForm.hours} onChange={(e) => setSettingsForm({ ...settingsForm, hours: e.target.value })} />
            <Input label="Turnaround" value={settingsForm.turnaround} onChange={(e) => setSettingsForm({ ...settingsForm, turnaround: e.target.value })} />
            <Input label="Delivery Fee ($)" type="number" step="0.25" min="0" value={settingsForm.delivery_fee} onChange={(e) => setSettingsForm({ ...settingsForm, delivery_fee: e.target.value })} />
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Shop Map Coordinates ({settingsForm.latitude}, {settingsForm.longitude})
            </label>
            <BranchPolygonMap
              mode="pin"
              pinPosition={{ lat: settingsForm.latitude, lng: settingsForm.longitude }}
              onPinChange={(pos) => setSettingsForm((prev) => ({ ...prev, latitude: pos.lat, longitude: pos.lng }))}
              height="240px"
            />
          </div>
          <Button type="submit" size="sm" disabled={savingSettings}>
            {savingSettings ? 'Saving...' : 'Save Shop Settings'}
          </Button>
        </form>
      )}
    </div>
  );
};
