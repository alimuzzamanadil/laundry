import React, { useEffect, useState } from 'react';
import { shopsApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';

export const ShopCapacitySection = () => {
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({
    max_daily_orders: '25',
    max_daily_weight_kg: '200',
    max_active_orders: '50',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const loadCapacity = async () => {
    const res = await shopsApi.getCapacityStatus();
    const d = res.data;
    setStatus(d);
    setForm({
      max_daily_orders: String(d.max_daily_orders),
      max_daily_weight_kg: String(d.max_daily_weight_kg),
      max_active_orders: String(d.max_active_orders),
    });
  };

  useEffect(() => {
    loadCapacity().catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await shopsApi.updateCapacity({
        max_daily_orders: Number(form.max_daily_orders),
        max_daily_weight_kg: Number(form.max_daily_weight_kg),
        max_active_orders: Number(form.max_active_orders),
      });
      setMsg('Capacity limits updated.');
      await loadCapacity();
    } finally {
      setSaving(false);
    }
  };

  const pct = (val, max) => (max > 0 ? Math.min(100, Math.round((val / max) * 100)) : 0);

  return (
    <div className="space-y-6">
      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{msg}</div>}

      {status && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs text-slate-500 font-medium">Today&apos;s Orders</p>
            <p className="text-xl font-bold text-slate-900">
              {status.today_orders_count} / {status.max_daily_orders}
            </p>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-primary-600"
                style={{ width: `${pct(status.today_orders_count, status.max_daily_orders)}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs text-slate-500 font-medium">Active Laundry Weight</p>
            <p className="text-xl font-bold text-slate-900">
              {status.active_weight_kg.toFixed(1)} / {status.max_daily_weight_kg} KG
            </p>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-emerald-600"
                style={{ width: `${pct(status.active_weight_kg, status.max_daily_weight_kg)}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs text-slate-500 font-medium">Active Orders in Pipeline</p>
            <p className="text-xl font-bold text-slate-900">
              {status.active_orders_count} / {status.max_active_orders}
            </p>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-amber-500"
                style={{ width: `${pct(status.active_orders_count, status.max_active_orders)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Configure Shop Capacity Limits</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Max Daily Orders"
            type="number"
            min="1"
            value={form.max_daily_orders}
            onChange={(e) => setForm({ ...form, max_daily_orders: e.target.value })}
            required
          />
          <Input
            label="Max Daily Weight (KG)"
            type="number"
            min="0"
            step="0.5"
            value={form.max_daily_weight_kg}
            onChange={(e) => setForm({ ...form, max_daily_weight_kg: e.target.value })}
            required
          />
          <Input
            label="Max Active Orders"
            type="number"
            min="1"
            value={form.max_active_orders}
            onChange={(e) => setForm({ ...form, max_active_orders: e.target.value })}
            required
          />
        </div>
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? 'Saving...' : 'Save Capacity Configuration'}
        </Button>
      </form>
    </div>
  );
};
