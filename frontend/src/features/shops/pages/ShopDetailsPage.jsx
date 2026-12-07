import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Clock, Star, Truck, CheckCircle2 } from 'lucide-react';
import { shopsApi } from '../api';
import { Button } from '../../../components/Button';

export const ShopDetailsPage = () => {
  const { shopId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const preselectedService = location.state?.service || null;
  const [shop, setShop] = useState(location.state?.shop || null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(!location.state?.shop);

  useEffect(() => {
    if (!shop && shopId) {
      shopsApi
        .getShopById(shopId)
        .then((res) => setShop(res.data))
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    }
    if (shopId) {
      shopsApi
        .getShopReviews(shopId)
        .then((res) => setReviews(res.data || []))
        .catch(() => {});
    }
  }, [shop, shopId]);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading shop details...</div>;
  }

  if (!shop) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <p className="text-slate-600 text-sm">Shop not found.</p>
        <Link to="/services" className="text-primary-600 text-sm font-semibold hover:underline">
          ← Back to Services
        </Link>
      </div>
    );
  }

  const rating = Number(shop.rating ?? 5);
  const reviewCount = shop.review_count ?? shop.reviewCount ?? 0;
  const deliveryFee = Number(shop.delivery_fee ?? shop.deliveryFee ?? 0);
  const servicesList = shop.services || [];

  const handleBookOrder = (serviceItem = preselectedService) => {
    navigate('/orders/new', {
      state: {
        shop,
        preselectedService: serviceItem || null,
      },
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:underline mb-3"
        >
          <ArrowLeft size={16} />
          Back to Shops
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{shop.name}</h1>
                {shop.badge && (
                  <span className="text-xs bg-primary-50 text-primary-700 px-2.5 py-1 rounded-full font-semibold">
                    {shop.badge}
                  </span>
                )}
              </div>
              {shop.tagline && <p className="text-sm text-slate-500">{shop.tagline}</p>}
            </div>

            <Button size="lg" variant="primary" onClick={() => handleBookOrder(preselectedService)}>
              Book Order Now →
            </Button>
          </div>

          {shop.description && (
            <p className="text-sm text-slate-600 leading-relaxed">{shop.description}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className="bg-slate-50 rounded-xl p-3.5 text-xs space-y-1">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Star size={14} className="text-amber-400 fill-amber-400" />
                Rating
              </span>
              <p className="font-bold text-slate-800 text-sm">
                {rating.toFixed(1)} ({reviewCount} reviews)
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 text-xs space-y-1">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <MapPin size={14} className="text-slate-400" />
                Location
              </span>
              <p className="font-semibold text-slate-800">{shop.location}</p>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 text-xs space-y-1">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Clock size={14} className="text-slate-400" />
                Hours & Turnaround
              </span>
              <p className="font-semibold text-slate-800">{shop.hours}</p>
              <p className="text-slate-500">Avg. {shop.turnaround}</p>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 text-xs space-y-1">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Truck size={14} className="text-slate-400" />
                Pickup & Contact
              </span>
              <p className="font-semibold text-slate-800">
                {deliveryFee === 0 ? 'Free Delivery' : `Delivery $${deliveryFee.toFixed(2)}`}
              </p>
              <p className="text-slate-500 flex items-center gap-1">
                <Phone size={11} /> {shop.phone}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Services & Pricing at This Shop</h2>
          <span className="text-xs text-slate-400">{servicesList.length} services</span>
        </div>

        <div className="divide-y divide-slate-100">
          {servicesList.map((srv) => {
            const isHighlighted =
              preselectedService &&
              (srv.service_id === preselectedService.id ||
                srv.name?.toLowerCase() === preselectedService.name?.toLowerCase() ||
                srv.category === preselectedService.category);

            return (
              <div
                key={srv.service_id || `${srv.category}-${srv.name}`}
                className={`py-4 flex flex-wrap items-center justify-between gap-4 ${
                  isHighlighted ? 'bg-primary-50/50 -mx-3 px-3 rounded-xl' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 text-sm">{srv.name}</span>
                    <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                      {srv.category}
                    </span>
                    {isHighlighted && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-primary-700 font-semibold">
                        <CheckCircle2 size={12} /> Selected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">Turnaround: {srv.turnaround}</p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-lg font-bold text-slate-900">${Number(srv.price).toFixed(2)}</span>
                    <span className="text-xs text-slate-500 ml-1">/ {srv.unit_type}</span>
                  </div>
                  <Button
                    size="sm"
                    variant={isHighlighted ? 'primary' : 'outline'}
                    onClick={() => handleBookOrder(srv)}
                  >
                    Book
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Customer Reviews ({reviews.length})</h2>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
            <Star size={15} className="text-amber-400 fill-amber-400" />
            {rating.toFixed(1)} avg
          </span>
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews yet. Complete an order to be the first to review {shop.name}!</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{rev.customer_name}</span>
                  <span className="text-slate-400">{new Date(rev.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={14}
                      className={n <= rev.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}
                    />
                  ))}
                </div>
                {rev.comment && <p className="text-sm text-slate-600">{rev.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
