import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Store, Trash2 } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { catalogApi } from '../../catalog/api';
import { shopsApi } from '../api';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';

const UNIT_TYPES = ['KG', 'PIECE', 'PAIR', 'ITEM'];

export const RegisterShopPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [existingShop, setExistingShop] = useState(null);
  const [catalogServices, setCatalogServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState({});
  const [newServices, setNewServices] = useState([]);
  const [form, setForm] = useState({
    name: '',
    tagline: '',
    description: '',
    location: '',
    area: '',
    phone: '',
    hours: '8:00 AM - 9:00 PM',
    turnaround: '24 hrs',
    delivery_fee: '0',
    latitude: 23.8103,
    longitude: 90.4125,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    catalogApi
      .getServices()
      .then((res) => setCatalogServices(res.data || []))
      .catch((err) => setError(err.message));

    if (user && user.role !== 'ADMIN') {
      shopsApi
        .getMyShop()
        .then((res) => setExistingShop(res.data || null))
        .catch(() => {});
    }
  }, [user]);

  const toggleService = (service) => {
    setSelectedServices((prev) => {
      const next = { ...prev };
      if (next[service.id]) {
        delete next[service.id];
      } else {
        next[service.id] = {
          price: String(parseFloat(service.price_per_unit).toFixed(2)),
          turnaround: form.turnaround || '24 hrs',
        };
      }
      return next;
    });
  };

  const updateServiceField = (serviceId, field, value) => {
    setSelectedServices((prev) => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        [field]: value,
      },
    }));
  };

  const addNewServiceRow = () => {
    setNewServices((prev) => [
      ...prev,
      {
        name: '',
        category: 'SPECIALTY',
        unit_type: 'PIECE',
        description: '',
        price: '5.00',
        turnaround: form.turnaround || '24 hrs',
      },
    ]);
  };

  const updateNewServiceRow = (index, field, value) => {
    setNewServices((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const removeNewServiceRow = (index) => {
    setNewServices((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const servicesPayload = Object.entries(selectedServices).map(([service_id, cfg]) => ({
      service_id,
      price: parseFloat(cfg.price),
      turnaround: cfg.turnaround,
    }));

    const newServicesPayload = newServices
      .filter((ns) => ns.name.trim().length > 0)
      .map((ns) => ({
        name: ns.name.trim(),
        category: ns.category.trim() || 'GENERAL',
        unit_type: ns.unit_type,
        description: ns.description.trim() || undefined,
        price: parseFloat(ns.price),
        turnaround: ns.turnaround,
      }));

    if (servicesPayload.length === 0 && newServicesPayload.length === 0) {
      setError('Please select or add at least one service and set its price.');
      return;
    }

    setLoading(true);
    try {
      await shopsApi.registerShop({
        ...form,
        delivery_fee: parseFloat(form.delivery_fee || 0),
        services: servicesPayload,
        new_services: newServicesPayload,
      });
      navigate('/shop-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role === 'ADMIN') {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
        <Store size={32} className="mx-auto text-slate-400" />
        <h1 className="text-xl font-bold text-slate-900">Admin Cannot Register Shops</h1>
        <p className="text-sm text-slate-500">
          Shop owners submit registration requests from their own accounts. As an Admin, you can review and approve requests in the Admin Panel.
        </p>
        <Link to="/admin/shops">
          <Button variant="primary">Go to Shop Requests</Button>
        </Link>
      </div>
    );
  }

  if (existingShop && (existingShop.status === 'PENDING' || existingShop.status === 'APPROVED')) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
        <Store size={32} className="mx-auto text-primary-600" />
        <h1 className="text-xl font-bold text-slate-900">
          {existingShop.status === 'APPROVED' ? 'Your Shop Is Approved!' : 'Registration Already Submitted'}
        </h1>
        <p className="text-sm text-slate-500">
          {existingShop.status === 'APPROVED'
            ? `"${existingShop.name}" is live on FoldDash. Open your Shop Dashboard to manage orders.`
            : `"${existingShop.name}" is currently awaiting Admin approval.`}
        </p>
        <Link to="/shop-dashboard">
          <Button variant="primary">Open Shop Dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start gap-3">
        <div className="p-2.5 bg-primary-50 text-primary-600 rounded-xl border border-primary-100">
          <Store size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Register Your Laundry Shop</h1>
          <p className="text-sm text-slate-500 mt-1">
            List your shop location, operating hours, and custom service pricing on FoldDash.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-semibold text-slate-900 border-b border-slate-100 pb-2">
            1. Shop Profile & Location
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Shop Name"
              id="shop-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Crystal Clean Laundry"
            />
            <Input
              label="Tagline"
              id="shop-tagline"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="Fast eco-friendly wash & press"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Address / Location"
              id="shop-location"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="742 Evergreen Terrace, Suite 2"
            />
            <Input
              label="Area / Neighborhood"
              id="shop-area"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
              placeholder="Downtown"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Phone Number"
              id="shop-phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 (555) 123-4567"
            />
            <Input
              label="Opening Hours"
              id="shop-hours"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              placeholder="8:00 AM - 9:00 PM"
            />
            <Input
              label="Avg. Turnaround"
              id="shop-turnaround"
              value={form.turnaround}
              onChange={(e) => setForm({ ...form, turnaround: e.target.value })}
              placeholder="24 hrs"
            />
            <Input
              label="Delivery Fee ($)"
              id="shop-delivery-fee"
              type="number"
              min="0"
              step="0.25"
              value={form.delivery_fee}
              onChange={(e) => setForm({ ...form, delivery_fee: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Pin Shop Location on Map ({form.latitude}, {form.longitude})
            </label>
            <BranchPolygonMap
              mode="pin"
              pinPosition={{ lat: Number(form.latitude), lng: Number(form.longitude) }}
              onPinChange={(pos) => setForm((prev) => ({ ...prev, latitude: pos.lat, longitude: pos.lng }))}
              height="240px"
            />
          </div>

          <div>
            <label htmlFor="shop-description" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              About Your Shop
            </label>
            <textarea
              id="shop-description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your machines, detergents, specialties, and pickup policies..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div>
              <h2 className="font-semibold text-slate-900">2. Services Offered & Pricing</h2>
              <p className="text-xs text-slate-500">
                Select existing services or add a brand-new service (it will also appear on the Services page).
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addNewServiceRow}>
              <Plus size={14} className="mr-1" /> Add New Service
            </Button>
          </div>

          <div className="space-y-3">
            {catalogServices.map((srv) => {
              const selected = selectedServices[srv.id];
              return (
                <div
                  key={srv.id}
                  className={`border rounded-xl p-4 transition ${
                    selected ? 'border-primary-300 bg-primary-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selected)}
                        onChange={() => toggleService(srv)}
                        className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      />
                      <div>
                        <p className="font-semibold text-sm text-slate-900">{srv.name}</p>
                        <p className="text-xs text-slate-500">
                          {srv.category} • Unit: {srv.unit_type}
                        </p>
                      </div>
                    </label>

                    {selected && (
                      <div className="flex items-center gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500">
                            Your Cost ($ / {srv.unit_type})
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.05"
                            required
                            value={selected.price}
                            onChange={(e) => updateServiceField(srv.id, 'price', e.target.value)}
                            className="w-28 px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500">
                            Turnaround
                          </label>
                          <input
                            type="text"
                            value={selected.turnaround}
                            onChange={(e) => updateServiceField(srv.id, 'turnaround', e.target.value)}
                            className="w-28 px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {newServices.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                New Custom Services
              </h3>
              {newServices.map((ns, index) => (
                <div
                  key={index}
                  className="border border-primary-200 bg-primary-50/30 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary-700">
                      New Service #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNewServiceRow(index)}
                      className="text-rose-600 hover:text-rose-700 text-xs inline-flex items-center gap-1"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <Input
                      label="Service Name"
                      required
                      value={ns.name}
                      onChange={(e) => updateNewServiceRow(index, 'name', e.target.value)}
                      placeholder="e.g. Sneaker Cleaning"
                    />
                    <Input
                      label="Category"
                      value={ns.category}
                      onChange={(e) => updateNewServiceRow(index, 'category', e.target.value)}
                      placeholder="SPECIALTY"
                    />
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                        Unit Type
                      </label>
                      <select
                        value={ns.unit_type}
                        onChange={(e) => updateNewServiceRow(index, 'unit_type', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        {UNIT_TYPES.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Cost ($)"
                      type="number"
                      min="0"
                      step="0.05"
                      required
                      value={ns.price}
                      onChange={(e) => updateNewServiceRow(index, 'price', e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <Input
                        label="Description"
                        value={ns.description}
                        onChange={(e) => updateNewServiceRow(index, 'description', e.target.value)}
                        placeholder="Deep sole & upper sanitization for sneakers"
                      />
                    </div>
                    <Input
                      label="Turnaround"
                      value={ns.turnaround}
                      onChange={(e) => updateNewServiceRow(index, 'turnaround', e.target.value)}
                      placeholder="24 hrs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/services')}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={loading}>
            {loading ? 'Registering Shop...' : 'Register Shop on FoldDash'}
          </Button>
        </div>
      </form>
    </div>
  );
};
