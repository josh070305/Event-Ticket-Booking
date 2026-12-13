import React from 'react';
import { SearchFilterValues } from '../types';

interface SearchFiltersProps {
  filters: SearchFilterValues;
  onChange: (next: SearchFilterValues) => void;
  onSearch: (e: React.FormEvent) => void;
  onReset: () => void;
  loading?: boolean;
}

export function SearchFilters({
  filters,
  onChange,
  onSearch,
  onReset,
  loading = false,
}: SearchFiltersProps) {
  const updateField = (field: keyof SearchFilterValues, value: string) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <form
      onSubmit={onSearch}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="block text-xs font-medium text-slate-700">
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Rock"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-700">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="e.g. Bengaluru"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-700">
            Category
          </label>
          <input
            id="filter-category"
            type="text"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
            placeholder="e.g. Music"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-700">
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.minPrice}
              onChange={(e) => updateField('minPrice', e.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-700">
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              placeholder="5000"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-from" className="block text-xs font-medium text-slate-700">
            From Date &amp; Time
          </label>
          <input
            id="filter-from"
            type="datetime-local"
            value={filters.from}
            onChange={(e) => updateField('from', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-to" className="block text-xs font-medium text-slate-700">
            To Date &amp; Time
          </label>
          <input
            id="filter-to"
            type="datetime-local"
            value={filters.to}
            onChange={(e) => updateField('to', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Apply Filters'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
