import React, { useEffect, useState } from 'react';
import { AlertTriangle, Calendar, Plus, Trash2 } from 'lucide-react';
import { shopsApi } from '../api';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const ShopAvailabilitySection = ({ shop, onRefreshShop }) => {
  const [shifts, setShifts] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [acceptance, setAcceptance] = useState({
    accepting_orders: shop.accepting_orders !== false,
    pause_until: shop.pause_until ? shop.pause_until.slice(0, 16) : '',
    vacation_start: shop.vacation_start ? shop.vacation_start.slice(0, 10) : '',
    vacation_end: shop.vacation_end ? shop.vacation_end.slice(0, 10) : '',
  });
  const [excForm, setExcForm] = useState({
    start_date: '',
    end_date: '',
    exception_type: 'CLOSED',
    custom_open_time: '09:00',
    custom_close_time: '18:00',
    reduced_max_orders: '10',
    reason: '',
  });
  const [conflictWarning, setConflictWarning] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSchedule = async () => {
    try {
      const [hRes, eRes] = await Promise.all([
        shopsApi.getWeeklyHours(),
        shopsApi.listExceptions(),
      ]);
      setShifts(hRes.data || []);
      setExceptions(eRes.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  const handleSaveAcceptance = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await shopsApi.updateAcceptance({
        accepting_orders: acceptance.accepting_orders,
        pause_until: acceptance.pause_until || null,
        vacation_start: acceptance.vacation_start || null,
        vacation_end: acceptance.vacation_end || null,
      });
      setSuccess('Order acceptance & vacation settings saved.');
      await onRefreshShop();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWeeklyHours = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await shopsApi.saveWeeklyHours(
        shifts.map((s) => ({
          day_of_week: Number(s.day_of_week),
          shift_index: Number(s.shift_index),
          is_enabled: Boolean(s.is_enabled),
          open_time: s.open_time.slice(0, 5),
          close_time: s.close_time.slice(0, 5),
        }))
      );
      setSuccess('Weekly operating hours saved (Asia/Dhaka).');
      await loadSchedule();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const addShiftForDay = (day) => {
    const dayShifts = shifts.filter((s) => s.day_of_week === day);
    const nextIndex = dayShifts.length + 1;
    setShifts([
      ...shifts,
      {
        day_of_week: day,
        shift_index: nextIndex,
        is_enabled: true,
        open_time: '14:00:00',
        close_time: '21:00:00',
      },
    ]);
  };

  const handleCreateException = async (acknowledge = false) => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await shopsApi.createException({
        ...excForm,
        end_date: excForm.end_date || excForm.start_date,
        reduced_max_orders:
          excForm.exception_type === 'REDUCED_CAPACITY' ? Number(excForm.reduced_max_orders || 0) : null,
        acknowledge_conflicts: acknowledge,
      });
      if (res.conflict_detected) {
        setConflictWarning(res);
      } else {
        setConflictWarning(null);
        setExcForm({
          start_date: '',
          end_date: '',
          exception_type: 'CLOSED',
          custom_open_time: '09:00',
          custom_close_time: '18:00',
          reduced_max_orders: '10',
          reason: '',
        });
        setSuccess('Availability exception saved and branch notified.');
        await loadSchedule();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>}

      {/* Order Acceptance & Vacation Mode */}
      <form onSubmit={handleSaveAcceptance} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Order Acceptance &amp; Vacation Mode</h2>
            <p className="text-xs text-slate-500">
              Pause new orders immediately or schedule a future vacation. Existing confirmed orders remain active.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={acceptance.accepting_orders}
              onChange={(e) => setAcceptance({ ...acceptance, accepting_orders: e.target.checked })}
              className="h-4 w-4 rounded text-emerald-600"
            />
            <span>{acceptance.accepting_orders ? 'Accepting New Orders (ON)' : 'Paused (OFF)'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Pause Until (Optional)"
            type="datetime-local"
            value={acceptance.pause_until}
            onChange={(e) => setAcceptance({ ...acceptance, pause_until: e.target.value })}
          />
          <Input
            label="Vacation Start Date"
            type="date"
            value={acceptance.vacation_start}
            onChange={(e) => setAcceptance({ ...acceptance, vacation_start: e.target.value })}
          />
          <Input
            label="Vacation End Date"
            type="date"
            value={acceptance.vacation_end}
            onChange={(e) => setAcceptance({ ...acceptance, vacation_end: e.target.value })}
          />
        </div>
        <Button type="submit" size="sm" disabled={saving}>Save Acceptance Settings</Button>
      </form>

      {/* Weekly Operating Hours */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Weekly Operating Hours (Asia/Dhaka)</h2>
            <p className="text-xs text-slate-500">Enable/disable days and configure multiple shifts per day.</p>
          </div>
          <Button size="sm" onClick={handleSaveWeeklyHours} disabled={saving}>
            Save Weekly Schedule
          </Button>
        </div>

        <div className="divide-y divide-slate-100">
          {WEEKDAYS.map((dayName, dayIdx) => {
            const dayShifts = shifts.filter((s) => s.day_of_week === dayIdx);
            return (
              <div key={dayName} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="w-36 font-semibold text-sm text-slate-800">{dayName}</div>
                <div className="flex-1 space-y-2">
                  {dayShifts.map((sh, i) => (
                    <div key={`${dayIdx}-${sh.shift_index}-${i}`} className="flex flex-wrap items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={sh.is_enabled}
                        onChange={(e) => {
                          setShifts((prev) =>
                            prev.map((row) =>
                              row.day_of_week === dayIdx && row.shift_index === sh.shift_index
                                ? { ...row, is_enabled: e.target.checked }
                                : row
                            )
                          );
                        }}
                      />
                      <span className="text-slate-500">Shift {sh.shift_index}:</span>
                      <input
                        type="time"
                        value={sh.open_time.slice(0, 5)}
                        disabled={!sh.is_enabled}
                        onChange={(e) => {
                          setShifts((prev) =>
                            prev.map((row) =>
                              row.day_of_week === dayIdx && row.shift_index === sh.shift_index
                                ? { ...row, open_time: `${e.target.value}:00` }
                                : row
                            )
                          );
                        }}
                        className="rounded border border-slate-300 px-2 py-1"
                      />
                      <span>to</span>
                      <input
                        type="time"
                        value={sh.close_time.slice(0, 5)}
                        disabled={!sh.is_enabled}
                        onChange={(e) => {
                          setShifts((prev) =>
                            prev.map((row) =>
                              row.day_of_week === dayIdx && row.shift_index === sh.shift_index
                                ? { ...row, close_time: `${e.target.value}:00` }
                                : row
                            )
                          );
                        }}
                        className="rounded border border-slate-300 px-2 py-1"
                      />
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => addShiftForDay(dayIdx)}>
                  <Plus size={13} className="mr-1" /> Add Shift
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Special Availability Exceptions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-primary-600" />
          <h2 className="text-lg font-bold text-slate-900">Special Availability Exceptions</h2>
        </div>

        {conflictWarning && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertTriangle size={16} className="text-amber-600" />
              <span>Schedule Conflict Detected</span>
            </div>
            <p>{conflictWarning.message}</p>
            <p className="font-mono">
              Affected Orders: {(conflictWarning.affected_orders || []).map((o) => `#${o.id.slice(0, 8)}`).join(', ')}
            </p>
            <div className="flex gap-2 pt-1">
              <Button size="sm" onClick={() => handleCreateException(true)}>
                Acknowledge &amp; Save Exception
              </Button>
              <Button size="sm" variant="outline" onClick={() => setConflictWarning(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Input
            label="Start Date"
            type="date"
            value={excForm.start_date}
            onChange={(e) => setExcForm({ ...excForm, start_date: e.target.value })}
          />
          <Input
            label="End Date"
            type="date"
            value={excForm.end_date}
            onChange={(e) => setExcForm({ ...excForm, end_date: e.target.value })}
          />
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Exception Type</label>
            <select
              value={excForm.exception_type}
              onChange={(e) => setExcForm({ ...excForm, exception_type: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="CLOSED">Fully Closed</option>
              <option value="NO_NEW_ORDERS">Stop New Orders</option>
              <option value="NO_PROCESSING">Processing Unavailable</option>
              <option value="CUSTOM_HOURS">Custom Hours</option>
              <option value="REDUCED_CAPACITY">Reduced Capacity</option>
            </select>
          </div>
          {excForm.exception_type === 'REDUCED_CAPACITY' ? (
            <Input
              label="Max Orders / Day"
              type="number"
              min="0"
              value={excForm.reduced_max_orders}
              onChange={(e) => setExcForm({ ...excForm, reduced_max_orders: e.target.value })}
            />
          ) : (
            <Input
              label="Reason"
              placeholder="Holiday, maintenance..."
              value={excForm.reason}
              onChange={(e) => setExcForm({ ...excForm, reason: e.target.value })}
            />
          )}
        </div>
        <Button
          size="sm"
          disabled={!excForm.start_date || saving}
          onClick={() => handleCreateException(false)}
        >
          Add Date Exception
        </Button>

        {exceptions.length > 0 && (
          <div className="divide-y divide-slate-100 pt-3 border-t border-slate-100 text-xs">
            {exceptions.map((exc) => (
              <div key={exc.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-slate-800">{exc.exception_type}</span>{' '}
                  <span>
                    ({exc.start_date.slice(0, 10)} → {exc.end_date.slice(0, 10)})
                  </span>
                  {exc.reason && <span className="text-slate-500 ml-2">— {exc.reason}</span>}
                  {exc.conflict_acknowledged && (
                    <span className="ml-2 text-amber-700 font-semibold">[Conflicts Acknowledged]</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await shopsApi.deleteException(exc.id);
                    await loadSchedule();
                  }}
                  className="text-rose-500 hover:text-rose-700 p-1"
                  title="Remove exception"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
