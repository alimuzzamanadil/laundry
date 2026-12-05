import React, { useState, useEffect } from 'react';
import { shopsApi } from '../../shops/api';
import { ordersApi } from '../api';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import { BranchPolygonMap } from '../../../components/BranchPolygonMap';

export const OrderForm = ({ onSubmit, loading, initialShop = null, preselectedService = null }) => {
  const [shops, setShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState(initialShop?.id || '');
  const [selectedItems, setSelectedItems] = useState({});

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pinPos, setPinPos] = useState({ lat: 23.8103, lng: 90.4125 });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [coverage, setCoverage] = useState({ checked: false, covered: false, branch: null, message: '' });
  const [saveAddressLabel, setSaveAddressLabel] = useState('');

  const [pickupDate, setPickupDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    shopsApi.getShops().then((res) => {
      const list = res.data || [];
      setShops(list);
      if (!initialShop && list.length > 0 && !selectedShopId) {
        setSelectedShopId(list[0].id);
      }
    });

    ordersApi.getAddresses().then((res) => {
      const addrs = res.data || [];
      setSavedAddresses(addrs);
      const def = addrs.find((a) => a.is_default) || addrs[0];
      if (def) {
        setSelectedAddressId(def.id);
        setPickupAddress(def.address_line);
        setDeliveryAddress(def.address_line);
        setPinPos({ lat: Number(def.latitude), lng: Number(def.longitude) });
      }
    }).catch(() => {});
  }, [initialShop]);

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

  const itemsTotal = Object.entries(selectedItems).reduce((sum, [serviceId, qty]) => {
    const s = shopServices.find((srv) => srv.service_id === serviceId);
    return sum + (s ? parseFloat(s.price) * qty : 0);
  }, 0);
  const deliveryFee = Number(activeShop?.delivery_fee || 0);
  const estimatedTotal = itemsTotal + (Object.keys(selectedItems).length > 0 ? deliveryFee : 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const items = Object.entries(selectedItems).map(([service_id, quantity]) => ({
      service_id,
      quantity,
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
      notes,
      items,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white p-6 border border-slate-200 rounded-xl space-y-3">
        <h3 className="font-semibold text-slate-900 border-b pb-2">1. Select Laundry Shop (One Shop per Order)</h3>
        <select
          value={selectedShopId}
          onChange={(e) => {
            setSelectedShopId(e.target.value);
            setSelectedItems({});
          }}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
          required
        >
          <option value="">-- Choose a laundry shop --</option>
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} — {s.location} (Delivery: ${Number(s.delivery_fee || 0).toFixed(2)})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white p-6 border border-slate-200 rounded-xl space-y-4">
        <h3 className="font-semibold text-slate-900 border-b pb-2">2. Select Laundry Items</h3>
        {shopServices.length === 0 ? (
          <p className="text-sm text-slate-500">Select a laundry shop above to view its available services.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shopServices.map((service) => {
              const qty = selectedItems[service.service_id] || 0;
              return (
                <div key={service.service_id} className="border border-slate-200 rounded-lg p-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-sm text-slate-800">{service.name}</p>
                    <p className="text-xs text-slate-500">
                      ${Number(service.price).toFixed(2)} / {service.unit_type} • {service.turnaround}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(service.service_id, -1)}
                      className="w-7 h-7 rounded border border-slate-300 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(service.service_id, 1)}
                      className="w-7 h-7 rounded border border-slate-300 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white p-6 border border-slate-200 rounded-xl space-y-4">
        <h3 className="font-semibold text-slate-900 border-b pb-2">3. Pickup Location & Logistics Routing</h3>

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
              Click on the map to pin your exact pickup coordinates ({pinPos.lat}, {pinPos.lng}).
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
          {locationError && (
            <p className="text-xs text-rose-600">{locationError}</p>
          )}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Preferred Pickup Date & Time"
            type="datetime-local"
            value={pickupDate}
            onChange={(e) => setPickupDate(e.target.value)}
            required
          />
          <Input
            label="Special Instructions (Optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Gate code, delicate items..."
          />
        </div>
      </div>

      <div className="bg-white p-6 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Cash on Delivery • Includes ${deliveryFee.toFixed(2)} logistics fee
          </p>
          <p className="text-2xl font-bold text-primary-600">
            Estimated Total: ${estimatedTotal.toFixed(2)}
          </p>
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={loading || Object.keys(selectedItems).length === 0 || !coverage.covered}
        >
          {loading ? 'Placing Order...' : 'Confirm Cash Order'}
        </Button>
      </div>
    </form>
  );
};
