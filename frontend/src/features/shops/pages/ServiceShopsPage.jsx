import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { catalogApi } from '../../catalog/api';
import { shopsApi } from '../api';
import { ShopCard } from '../components/ShopCard';
import { Button } from '../../../components/Button';

export const ServiceShopsPage = () => {
  const { user } = useAuth();
  const { serviceId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [service, setService] = useState(location.state?.service || null);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sortBy, setSortBy] = useState('rating');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [srvRes, shopsRes] = await Promise.all([
          !service && serviceId ? catalogApi.getServiceById(serviceId) : Promise.resolve(null),
          shopsApi.getShops(serviceId ? { serviceId } : {}),
        ]);
        if (srvRes?.data) setService(srvRes.data);
        setShops(shopsRes?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [serviceId]);

  const locationOptions = Array.from(
    new Set(
      shops
        .map((s) => (s.area || '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const getShopServicePrice = (shop) => {
    if (!serviceId) return Number(shop.delivery_fee || 0);
    const matched = (shop.services || []).find((srv) => srv.service_id === serviceId);
    return matched ? Number(matched.price) : Number.MAX_SAFE_INTEGER;
  };

  const availableShops = shops
    .filter((shop) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const matchesText =
          shop.name.toLowerCase().includes(q) ||
          shop.location.toLowerCase().includes(q) ||
          (shop.area || '').toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (selectedArea) {
        const areaMatch =
          (shop.area || '').trim().toLowerCase() === selectedArea.toLowerCase() ||
          shop.location.toLowerCase().includes(selectedArea.toLowerCase());
        if (!areaMatch) return false;
      }

      if (minRating) {
        if (Number(shop.rating || 0) < Number(minRating)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return getShopServicePrice(a) - getShopServicePrice(b);
      if (sortBy === 'price_desc') return getShopServicePrice(b) - getShopServicePrice(a);
      return Number(b.rating || 0) - Number(a.rating || 0);
    });

  const handleSelectShop = (shop) => {
    navigate(`/shops/${shop.id}`, {
      state: { shop, service },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:underline"
          >
            <ArrowLeft size={16} />
            Back to All Services
          </Link>
          {user?.role !== 'ADMIN' && (
            <Link to="/shops/register">
              <Button size="sm" variant="outline">+ Register Your Shop</Button>
            </Link>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {service ? `Shops for ${service.name}` : 'Available Laundry Shops'}
              </h1>
              {service?.category && (
                <span className="text-xs bg-primary-50 text-primary-700 px-2.5 py-1 rounded-full font-semibold">
                  {service.category}
                </span>
              )}
            </div>
            {service?.description && (
              <p className="text-sm text-slate-500 mt-1 max-w-2xl">{service.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-60">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shop or address..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              aria-label="Filter by location"
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Locations</option>
              {locationOptions.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              aria-label="Filter by minimum rating"
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Ratings</option>
              <option value="4.8">4.8+ ★</option>
              <option value="4.5">4.5+ ★</option>
              <option value="4.0">4.0+ ★</option>
              <option value="3.5">3.5+ ★</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort shops"
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            {(search || selectedArea || minRating) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedArea('');
                  setMinRating('');
                }}
                className="text-xs font-semibold text-primary-600 hover:underline px-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">
            Available Shops ({availableShops.length})
          </h2>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading available shops...</div>
        ) : availableShops.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            No shops matched your search. Try another neighborhood or register a new shop!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {availableShops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                service={service}
                onSelect={handleSelectShop}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
