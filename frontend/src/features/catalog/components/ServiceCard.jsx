import React from 'react';
import { Button } from '../../../components/Button';

export const ServiceCard = ({ service, onSelect }) => {
  return (
    <div
      onClick={() => onSelect && onSelect(service)}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(service);
        }
      }}
      className={`bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
        onSelect ? 'cursor-pointer hover:border-primary-300' : ''
      }`}
    >
      <div>
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-lg text-slate-900">{service.name}</h3>
          <span className="text-xs bg-primary-50 text-primary-700 px-2.5 py-1 rounded-full font-medium">
            {service.category}
          </span>
        </div>
        <p className="text-slate-600 text-sm mb-4 leading-relaxed">{service.description}</p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">
          Per {service.unit_type}
        </span>
        {onSelect && (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(service);
            }}
          >
            View Shops →
          </Button>
        )}
      </div>
    </div>
  );
};
