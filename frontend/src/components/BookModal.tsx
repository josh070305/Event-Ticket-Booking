import React, { useState } from 'react';
import { EventItem } from '../types';
import { formatRupees } from './EventCard';

interface BookModalProps {
  event: EventItem;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
  onClose: () => void;
}

export function BookModal({ event, onConfirm, onClose }: BookModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validTickets = Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;
  const totalPrice = validTickets ? tickets * event.price : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validTickets) {
      setError(`Choose a whole number between 1 and ${event.seatsAvailable}`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="book-modal-title" className="text-lg font-bold text-slate-900">
              Book Tickets
            </h2>
            <p className="mt-1 text-sm text-slate-600">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <div className="flex justify-between">
              <span>Price per ticket</span>
              <span className="font-medium">{formatRupees(event.price)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Seats available</span>
              <span className="font-medium">{event.seatsAvailable}</span>
            </div>
          </div>

          <div>
            <label htmlFor="ticket-count" className="block text-sm font-medium text-slate-700">
              Number of Tickets
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={Number.isNaN(tickets) ? '' : tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3">
            <span className="text-sm font-medium text-indigo-900">Total Price</span>
            <span className="text-lg font-bold text-indigo-700">
              {formatRupees(totalPrice)}
            </span>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
