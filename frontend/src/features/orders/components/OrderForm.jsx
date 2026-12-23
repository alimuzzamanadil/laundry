import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, Clock, MapPin, Search, Star, Store, Truck, Calendar, AlertCircle } from 'lucide-react';
import { shopsApi } from '../../shops/api';
import { ordersApi } from '../api';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';

export const OrderForm = ({ onSubmit, loading, initialShop = null, preselectedService = null }) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [shops, setShops] = useState([]);
  const [shopsLoading, setShopsLoading] = useState(true);
  const [shopSearch, setShopSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [selectedShopId, setSelectedShopId] = useState(initialShop?.id || '');
  const [showShopPicker, setShowShopPicker] = useState(!initialShop);
  const [selectedItems, setSelectedItems] = useState({});

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pinPos, setPinPos] = useState({ lat: 23.8103, lng: 90.4125 });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [coverage, setCoverage] = useState({ checked: false, covered: false, branch: null, message: '' });
  const [deliveryQuote, setDeliveryQuote] = useState({
    distance_km: null,
    per_km_rate: 1.5,
    delivery_fee: 0,
    shop_has_coordinates: false,
  });
  const [saveAddressLabel, setSaveAddressLabel] = useState('');

  const [pickupDate, setPickupDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [availability, setAvailability] = useState({
    checking: false,
    checked: false,
    available: false,
    reason: '',
    estimated_pickup_window: '',
    earliest_delivery_date: '',
  });
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setShopsLoading(true);
    shopsApi
      .getShops()
      .then((res) => {
        const raw = res.data || [];
        // Deduplicate by shop id
        const uniqueMap = new Map();
        raw.forEach((s) => {
          if (s?.id && !uniqueMap.has(s.id)) uniqueMap.set(s.id, s);
        });
        const list = Array.from(uniqueMap.values());
        setShops(list);
      })
      .finally(() => setShopsLoading(false));

    ordersApi
      .getAddresses()
      .then((res) => {
        const addrs = res.data || [];
        setSavedAddresses(addrs);
        const def = addrs.find((a) => a.is_default) || addrs[0];
        if (def) {
          setSelectedAddressId(def.id);
          setPickupAddress(def.address_line);
          setDeliveryAddress(def.address_line);
          setPinPos({ lat: Number(def.latitude), lng: Number(def.longitude) });
        }
      })
      .catch(() => {});
  }, [initialShop]);

  // Build real service filter options from loaded shops
  const allServiceNames = useMemo(() => {
    const names = new Set();
    shops.forEach((sh) => {
      (sh.services || []).forEach((srv) => {
        if (srv.name) names.add(srv.name);
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [shops]);

  const filteredShops = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return shops.filter((s) => {
      if (q) {
        const matches =
          s.name?.toLowerCase().includes(q) ||
          s.location?.toLowerCase().includes(q) ||
          (s.area || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (serviceFilter) {
        const offers = (s.services || []).some((srv) => srv.name === serviceFilter);
        if (!offers) return false;
      }
      return true;
    });
  }, [shops, shopSearch, serviceFilter]);

  const activeShop =
    shops.find((s) => s.id === selectedShopId) ||
    (initialShop && initialShop.id === selectedShopId ? initialShop : null);

  const shopServices = activeShop?.services || [];

  useEffect(() => {
    if (preselectedService && shopServices.length > 0) {
      const match = shopServices.find(
        (s) =>
          s.service_id === (preselectedService.service_id || preselectedService.id) ||
          s.name?.toLowerCase() === preselectedService.name?.toLowerCase()
      );
      if (match) {
        setSelectedItems((prev) =>
          Object.keys(prev).length === 0 ? { [match.service_id]: 1 } : prev
        );
      }
    }
  }, [preselectedService, selectedShopId, shopServices.length]);

  useEffect(() => {
    if (!pinPos || pinPos.lat == null || pinPos.lng == null) return;
    ordersApi
      .checkBranchCoverage(pinPos.lat, pinPos.lng)
      .then((res) => {
        setCoverage({
          checked: true,
          covered: Boolean(res.covered),
          branch: res.branch || null,
          message: res.message || '',
        });
      })
      .catch(() => {
        setCoverage({ checked: true, covered: false, branch: null, message: 'Could not verify branch coverage.' });
      });
  }, [pinPos.lat, pinPos.lng]);

  // Fetch distance-based system delivery quote from selected shop to pickup location
  useEffect(() => {
    if (!selectedShopId || pinPos?.lat == null || pinPos?.lng == null) return;
    ordersApi
      .getDeliveryQuote({
        shop_id: selectedShopId,
        pickup_lat: pinPos.lat,
        pickup_lng: pinPos.lng,
      })
      .then((res) => {
        if (res.data) setDeliveryQuote(res.data);
      })
      .catch(() => {});
  }, [selectedShopId, pinPos.lat, pinPos.lng]);

  // Backend delivery date availability check
  useEffect(() => {
    if (!selectedShopId || !pickupDate || !deliveryDate) {
      setAvailability({
        checking: false,
        checked: false,
        available: false,
        reason: '',
        estimated_pickup_window: '',
        earliest_delivery_date: '',
      });
      return;
    }
    setAvailability((prev) => ({ ...prev, checking: true }));
    shopsApi
      .checkAvailability(selectedShopId, { pickup_date: pickupDate, delivery_date: deliveryDate })
      .then((res) => {
        setAvailability({
          checking: false,
          checked: true,
          available: Boolean(res.available),
          reason: res.reason || '',
          estimated_pickup_window: res.estimated_pickup_window || '',
          earliest_delivery_date: res.earliest_delivery_date || '',
        });
      })
      .catch((err) => {
        setAvailability({
          checking: false,
          checked: true,
          available: false,
          reason: err.message || 'Could not validate delivery availability.',
          estimated_pickup_window: '',
          earliest_delivery_date: '',
        });
      });
  }, [selectedShopId, pickupDate, deliveryDate]);

  const handleSelectSavedAddress = (addrId) => {
    setSelectedAddressId(addrId);
    const addr = savedAddresses.find((a) => a.id === addrId);
    if (addr) {
      setPickupAddress(addr.address_line);
      if (!deliveryAddress) setDeliveryAddress(addr.address_line);
      setPinPos({ lat: Number(addr.latitude), lng: Number(addr.longitude) });
    }
  };

  const reverseGeocodeAndFill = async (lat, lng) => {
    setSelectedAddressId('');
    setPinPos({ lat, lng });

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      if (res.ok) {
        const data = await res.json();
        const resolved = data?.display_name || `${lat}, ${lng}`;
        setPickupAddress((prevPickup) => {
          setDeliveryAddress((prevDel) =>
            !prevDel || prevDel === prevPickup ? resolved : prevDel
          );
          return resolved;
        });
      }
    } catch {
      setPickupAddress((prev) => prev || `${lat}, ${lng}`);
    }
  };

  const handleUseDeviceLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        await reverseGeocodeAndFill(lat, lng);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocationError(
          err.code === 1
            ? 'Location permission denied. Please allow location access or pin manually on the map.'
            : 'Unable to retrieve your current location. Please pin manually on the map.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveCurrentAddress = async () => {
    if (!pickupAddress.trim()) return;
    try {
      const res = await ordersApi.createAddress({
        label: saveAddressLabel.trim() || 'Saved Location',
        address_line: pickupAddress.trim(),
        latitude: pinPos.lat,
        longitude: pinPos.lng,
        is_default: savedAddresses.length === 0,
      });
      setSavedAddresses((prev) => [res.data, ...prev]);
      setSelectedAddressId(res.data.id);
      setSaveAddressLabel('');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleQuantityChange = (serviceId, delta) => {
    const current = selectedItems[serviceId] || 0;
    const next = Math.max(0, current + delta);
    if (next === 0) {
      const copy = { ...selectedItems };
      delete copy[serviceId];
      setSelectedItems(copy);
    } else {
      setSelectedItems({ ...selectedItems, [serviceId]: next });
    }
  };

  const selectedItemsList = Object.entries(selectedItems)
    .map(([serviceId, qty]) => {
      const srv = shopServices.find((s) => s.service_id === serviceId);
      return srv ? { ...srv, quantity: qty, subtotal: Number(srv.price) * qty } : null;
    })
    .filter(Boolean);

  const itemsTotal = selectedItemsList.reduce((sum, item) => sum + item.subtotal, 0);
  const deliveryFee = Number(deliveryQuote?.delivery_fee || 0);
  const estimatedTotal = itemsTotal + (selectedItemsList.length > 0 ? deliveryFee : 0);

  const step1Done = Boolean(activeShop);
  const step2Done = selectedItemsList.length > 0;
  const step3Done =
    pickupAddress.trim().length >= 5 &&
    coverage.covered &&
    Boolean(pickupDate) &&
    Boolean(deliveryDate) &&
    availability.available;

  const canSubmit = step1Done && step2Done && step3Done && !loading && !availability.checking;

  const minDeliveryStr = useMemo(() => {
    if (!pickupDate) return todayStr;
    const d = new Date(`${pickupDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  }, [pickupDate, todayStr]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    const items = selectedItemsList.map((item) => ({
      service_id: item.service_id,
      quantity: item.quantity,
    }));

    onSubmit({
      shop_id: selectedShopId,
      pickup_address_id: selectedAddressId || undefined,
      pickup_address: pickupAddress,
      delivery_address: deliveryAddress || pickupAddress,
      pickup_lat: pinPos.lat,
      pickup_lng: pinPos.lng,
      delivery_lat: pinPos.lat,
      delivery_lng: pinPos.lng,
      pickup_date: pickupDate,
      delivery_date: deliveryDate,
      notes,
      items,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 4-Step Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { num: 1, title: 'Select Shop', done: step1Done },
            { num: 2, title: 'Select Services', done: step2Done },
            { num: 3, title: 'Location & Dates', done: step3Done },
            { num: 4, title: 'Review & Confirm', done: canSubmit },
          ].map((st) => (
            <div
              key={st.num}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 border ${
                st.done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                  st.done ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'
                }`}
              >
                {st.done ? '✓' : st.num}
              </span>
              <span className="font-semibold truncate">{st.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* STEP 1: Select Laundry Shop */}
      <section className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">1. Selected Laundry Shop</h3>
            <p className="text-xs text-slate-500">
              {activeShop && !showShopPicker
                ? 'One shop per order — ready to choose services below'
                : `Choose one shop per order (${filteredShops.length} available)`}
            </p>
          </div>
          {activeShop && !showShopPicker && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowShopPicker(true)}
            >
              Change Shop
            </Button>
          )}
        </div>

        {activeShop && !showShopPicker ? (
          <div className="rounded-xl border border-emerald-600 bg-emerald-50/40 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Store size={20} />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900 text-sm">{activeShop.name}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircle2 size={11} /> Selected
                  </span>
                </div>
                <p className="text-xs text-slate-600 flex items-center gap-1">
                  <MapPin size={12} className="shrink-0 text-slate-400" />
                  {activeShop.location}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  {activeShop.rating != null && (
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <Star size={12} className="text-amber-400 fill-amber-400" />
                      {Number(activeShop.rating).toFixed(1)}
                    </span>
                  )}
                  {activeShop.turnaround && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} className="text-slate-400" />
                      {activeShop.turnaround}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Truck size={12} className="text-slate-400" />
                    Distance-based delivery
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  placeholder="Search shops by name or address..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-primary-500 focus:bg-white focus:outline-none"
                />
              </div>
              {allServiceNames.length > 0 && (
                <select
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                  aria-label="Filter by service"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-primary-500 focus:outline-none"
                >
                  <option value="">All Services</option>
                  {allServiceNames.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              )}
              {activeShop && (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowShopPicker(false)}>
                  Keep Selected
                </Button>
              )}
            </div>

            {shopsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-36 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
                ))}
              </div>
            ) : filteredShops.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No matching laundry shops found. Try clearing your search or service filter.
              </div>
            ) : (
              <div role="radiogroup" aria-label="Laundry shops" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredShops.map((shop) => {
                  const isSelected = shop.id === selectedShopId;
                  const srvPreview = (shop.services || []).slice(0, 3);
                  const extraCount = Math.max(0, (shop.services || []).length - 3);

                  return (
                    <button
                      key={shop.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        if (shop.id !== selectedShopId) {
                          setSelectedShopId(shop.id);
                          setSelectedItems({});
                        }
                        setShowShopPicker(false);
                      }}
                      className={`text-left rounded-xl border p-4 transition-all flex flex-col justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-500/20 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-primary-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected ? 'bg-emerald-600 text-white' : 'bg-primary-50 text-primary-600'
                              }`}
                            >
                              <Store size={18} />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-sm leading-tight">{shop.name}</p>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 line-clamp-1">
                                <MapPin size={11} className="shrink-0" />
                                {shop.location}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          {shop.rating != null && (
                            <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                              <Star size={12} className="text-amber-400 fill-amber-400" />
                              {Number(shop.rating).toFixed(1)}
                              {shop.review_count > 0 && (
                                <span className="text-slate-400">({shop.review_count})</span>
                              )}
                            </span>
                          )}
                          {shop.turnaround && (
                            <span className="inline-flex items-center gap-1">
                              <Clock size={12} className="text-slate-400" />
                              {shop.turnaround}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Truck size={12} className="text-slate-400" />
                            Distance-based delivery
                          </span>
                        </div>

                        {srvPreview.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {srvPreview.map((srv) => (
                              <span
                                key={srv.service_id}
                                className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                              >
                                {srv.name} (${Number(srv.price).toFixed(2)})
                              </span>
                            ))}
                            {extraCount > 0 && (
                              <span className="text-[11px] text-slate-500 px-1">+{extraCount} more</span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* STEP 2: Select Laundry Services */}
      <section className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-900 text-base">2. Select Laundry Services</h3>
          <p className="text-xs text-slate-500">
            {activeShop ? `Services & pricing offered by ${activeShop.name}` : 'Select a shop above first'}
          </p>
        </div>

        {shopServices.length === 0 ? (
          <p className="text-sm text-slate-500">Select a laundry shop above to view its available services.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shopServices.map((service) => {
              const qty = selectedItems[service.service_id] || 0;
              return (
                <div
                  key={service.service_id}
                  className={`border rounded-lg p-3.5 flex justify-between items-center transition ${
                    qty > 0 ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-800">{service.name}</p>
                    <p className="text-xs text-slate-500">
                      ${Number(service.price).toFixed(2)} / {service.unit_type} • {service.turnaround}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(service.service_id, -1)}
                      className="w-7 h-7 rounded border border-slate-300 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100"
                      aria-label={`Decrease ${service.name}`}
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(service.service_id, 1)}
                      className="w-7 h-7 rounded border border-slate-300 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100"
                      aria-label={`Increase ${service.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* STEP 3: Pickup Location & Schedule */}
      <section className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-900 text-base">3. Pickup Location &amp; Schedule</h3>
          <p className="text-xs text-slate-500">
            Pin your pickup address for automatic branch routing and choose your pickup &amp; delivery dates.
          </p>
        </div>

        {savedAddresses.length > 0 && (
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Use Saved Address
            </label>
            <select
              value={selectedAddressId}
              onChange={(e) => handleSelectSavedAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">-- Custom / Pin on Map --</option>
              {savedAddresses.map((addr) => (
                <option key={addr.id} value={addr.id}>
                  {addr.label}: {addr.address_line}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Click on the map to pin pickup coordinates ({pinPos.lat}, {pinPos.lng}).
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleUseDeviceLocation}
              disabled={locating}
            >
              {locating ? 'Detecting Location...' : 'Use My Current Location'}
            </Button>
          </div>
          {locationError && <p className="text-xs text-rose-600">{locationError}</p>}
          <BranchPolygonMap
            mode="pin"
            pinPosition={pinPos}
            onPinChange={(pos) => reverseGeocodeAndFill(pos.lat, pos.lng)}
            height="260px"
          />
        </div>

        {coverage.checked && (
          <div
            className={`rounded-lg px-4 py-3 text-xs font-medium border ${
              coverage.covered
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {coverage.covered
              ? `Assigned Logistics Branch: ${coverage.branch.name} (${coverage.branch.address})`
              : coverage.message || 'Service is not available at this pickup location.'}
          </div>
        )}

        {activeShop && (
          <div className="rounded-lg px-4 py-3 text-xs border border-primary-200 bg-primary-50/50 text-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span>
              Distance from <strong>{activeShop.name}</strong> to your pickup:{' '}
              <strong>
                {deliveryQuote.distance_km != null ? `${deliveryQuote.distance_km} km` : 'Standard zone'}
              </strong>
            </span>
            <span>
              System Delivery Charge:{' '}
              <strong className="text-primary-700">${deliveryFee.toFixed(2)}</strong>
              <span className="text-slate-500 ml-1">(${Number(deliveryQuote.per_km_rate || 0).toFixed(2)}/km)</span>
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Pickup Address"
            value={pickupAddress}
            onChange={(e) => {
              setSelectedAddressId('');
              setPickupAddress(e.target.value);
            }}
            placeholder="House, Road, Area"
            required
          />
          <Input
            label="Delivery Address"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            placeholder="Same as pickup if left blank"
          />
        </div>

        {!selectedAddressId && pickupAddress.trim().length >= 5 && (
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <input
              type="text"
              placeholder="Label (e.g. Home, Office)"
              value={saveAddressLabel}
              onChange={(e) => setSaveAddressLabel(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <Button type="button" variant="outline" size="sm" onClick={handleSaveCurrentAddress}>
              Save Pickup Address
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <Input
              label="Preferred Pickup Date"
              type="date"
              min={todayStr}
              value={pickupDate}
              onChange={(e) => {
                const nextPickup = e.target.value;
                setPickupDate(nextPickup);
                if (deliveryDate && deliveryDate <= nextPickup) {
                  setDeliveryDate('');
                }
              }}
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Estimated pickup window will be provided upon confirmation.
            </p>
          </div>

          <div>
            <Input
              label="Preferred Delivery Date"
              type="date"
              min={minDeliveryStr}
              disabled={!pickupDate}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Must be after your pickup date and meet shop turnaround ({activeShop?.turnaround || '24 hrs'}).
            </p>
          </div>
        </div>

        {availability.checking && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            Checking shop delivery availability...
          </div>
        )}

        {!availability.checking && availability.checked && (
          <div
            className={`rounded-lg px-4 py-3 text-xs font-medium border flex items-start gap-2 ${
              availability.available
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {availability.available ? (
              <>
                <Calendar size={15} className="shrink-0 mt-0.5 text-emerald-600" />
                <span>
                  Delivery date <strong>{deliveryDate}</strong> is available! Estimated pickup window:{' '}
                  <strong>{availability.estimated_pickup_window || '9:00 AM - 12:00 PM'}</strong>.
                </span>
              </>
            ) : (
              <>
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
                <span>{availability.reason}</span>
              </>
            )}
          </div>
        )}

        <Input
          label="Special Instructions (Optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Gate code, delicate items..."
        />
      </section>

      {/* STEP 4: Review and Confirm */}
      <section className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-900 text-base">4. Review &amp; Confirm</h3>
          <p className="text-xs text-slate-500">Verify all details before placing your cash order</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-2">
            <p className="font-semibold uppercase text-slate-400">Order &amp; Schedule</p>
            <p className="text-slate-700">
              <strong>Shop:</strong> {activeShop ? activeShop.name : 'Not selected'}
            </p>
            <p className="text-slate-700">
              <strong>Pickup Address:</strong> {pickupAddress || 'Not entered'}
            </p>
            <p className="text-slate-700">
              <strong>Pickup Date:</strong> {pickupDate || 'Not selected'}
              {availability.available && availability.estimated_pickup_window
                ? ` (${availability.estimated_pickup_window})`
                : ''}
            </p>
            <p className="text-slate-700">
              <strong>Requested Delivery Date:</strong> {deliveryDate || 'Not selected'}
            </p>
            <p className="text-slate-700">
              <strong>Payment Method:</strong> Cash on Final Delivery
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-semibold uppercase text-slate-400">Charges Breakdown</p>
            {selectedItemsList.length === 0 ? (
              <p className="text-slate-500">No services selected yet.</p>
            ) : (
              <ul className="space-y-1 text-slate-700">
                {selectedItemsList.map((item) => (
                  <li key={item.service_id} className="flex justify-between">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-medium">${item.subtotal.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-slate-100 pt-2 flex justify-between text-slate-600">
              <span>Service Charges</span>
              <span>${itemsTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                Delivery Charge
                {deliveryQuote.distance_km != null ? ` (${deliveryQuote.distance_km} km)` : ''}
              </span>
              <span>${(selectedItemsList.length > 0 ? deliveryFee : 0).toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-bold text-primary-700">
              <span>Final Total</span>
              <span>${estimatedTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Authoritative pricing and delivery availability are verified on the server upon confirmation.
          </p>
          <Button type="submit" size="lg" disabled={!canSubmit}>
            {loading ? 'Placing Order...' : 'Confirm Cash Order'}
          </Button>
        </div>
      </section>
    </form>
  );
};
