import React, { useEffect, useState } from 'react';
import { EventFormInput, EventItem } from '../types';

interface EventFormProps {
  editingEvent: EventItem | null;
  onSubmit: (data: EventFormInput, editingId?: number) => Promise<void>;
  onCancelEdit: () => void;
}

function toDatetimeLocalValue(isoString: string): string {
  const d = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventForm({ editingEvent, onSubmit, onCancelEdit }: EventFormProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [price, setPrice] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingEvent) {
      setCode(editingEvent.code);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTime(toDatetimeLocalValue(editingEvent.dateTime));
      setPrice(String(editingEvent.price));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
      setError(null);
    } else {
      setCode('');
      setName('');
      setVenue('');
      setCategory('');
      setDateTime('');
      setPrice('');
      setSeatsAvailable('');
      setError(null);
    }
  }, [editingEvent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !venue.trim() || !category.trim() || !dateTime) {
      setError('All event fields are required');
      return;
    }

    const parsedPrice = Number(price);
    const parsedSeats = Number(seatsAvailable);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Price must be 0 or greater');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setError('Seats available must be a whole number 0 or greater');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(
        {
          code: code.trim(),
          name: name.trim(),
          venue: venue.trim(),
          category: category.trim(),
          dateTime: new Date(dateTime).toISOString(),
          price: parsedPrice,
          seatsAvailable: parsedSeats,
        },
        editingEvent?.id
      );
      if (!editingEvent) {
        setCode('');
        setName('');
        setVenue('');
        setCategory('');
        setDateTime('');
        setPrice('');
        setSeatsAvailable('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">
          {editingEvent ? `Edit Event (${editingEvent.code})` : 'Create New Event'}
        </h2>
        {editingEvent && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Cancel Edit
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="event-code" className="block text-xs font-medium text-slate-700">
            Event Code
          </label>
          <input
            id="event-code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="EVT-2026-01"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="event-name" className="block text-xs font-medium text-slate-700">
            Event Name
          </label>
          <input
            id="event-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jazz Under Stars"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="event-venue" className="block text-xs font-medium text-slate-700">
            Venue
          </label>
          <input
            id="event-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Open Amphitheatre"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="event-category" className="block text-xs font-medium text-slate-700">
            Category
          </label>
          <input
            id="event-category"
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Music"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="event-datetime" className="block text-xs font-medium text-slate-700">
            Date &amp; Time
          </label>
          <input
            id="event-datetime"
            type="datetime-local"
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="event-price" className="block text-xs font-medium text-slate-700">
              Price (₹)
            </label>
            <input
              id="event-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="499.00"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="event-seats" className="block text-xs font-medium text-slate-700">
              Seats Available
            </label>
            <input
              id="event-seats"
              type="number"
              min="0"
              step="1"
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
              placeholder="100"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting
            ? 'Saving...'
            : editingEvent
              ? 'Update Event'
              : 'Create Event'}
        </button>
      </div>
    </form>
  );
}
