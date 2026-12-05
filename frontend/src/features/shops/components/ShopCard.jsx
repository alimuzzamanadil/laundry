import React from 'react';
import { MapPin, Star, Clock } from 'lucide-react';
import { Button } from '../../../components/Button';

export const ShopCard = ({ shop, service, onSelect }) => {
  const servicesList = shop.services || [];
  const matchedService = service
    ? servicesList.find(
        (s) =>
          s.service_id === service.id ||
          s.name?.toLowerCase() === service.name?.toLowerCase() ||
          s.category === service.category
      )
    : null;

  const rating = Number(shop.rating ?? 5);
  const reviewCount = shop.review_count ?? shop.reviewCount ?? 0;

  return (
    <div
      onClick={() => onSelect(shop)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(shop);
        }
      }}
      className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-primary-300 transition-all cursor-pointer flex flex-col justify-between space-y-4"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-lg text-slate-900">{shop.name}</h3>
            {shop.tagline && <p className="text-xs text-slate-500 mt-0.5">{shop.tagline}</p>}
          </div>
          {shop.badge && (
            <span className="shrink-0 text-xs bg-primary-50 text-primary-700 px-2.5 py-1 rounded-full font-semibold">
              {shop.badge}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            {rating.toFixed(1)} ({reviewCount})
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin size={14} className="text-slate-400" />
            {shop.area || shop.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock size={14} className="text-slate-400" />
            {matchedService?.turnaround || shop.turnaround}
          </span>
        </div>

        <p className="text-xs text-slate-500 line-clamp-2">{shop.location}</p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          {matchedService ? (
            <>
              <span className="text-xl font-bold text-slate-900">
                ${Number(matchedService.price).toFixed(2)}
              </span>
              <span className="text-xs text-slate-500 ml-1">/ {matchedService.unit_type}</span>
            </>
          ) : (
            <span className="text-xs font-medium text-slate-500">
              {servicesList.length} services available
            </span>
          )}
        </div>
        <Button
          size="sm"
          variant="primary"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(shop);
          }}
        >
          View Details →
        </Button>
      </div>
    </div>
  );
};
