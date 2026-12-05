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

  const availableShops = shops.filter((shop) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      shop.name.toLowerCase().includes(q) ||
      shop.location.toLowerCase().includes(q) ||
      (shop.area || '').toLowerCase().includes(q)
    );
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

          <div className="relative w-full md:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shop or neighborhood..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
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
