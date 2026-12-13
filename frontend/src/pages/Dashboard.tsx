import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { BookModal } from '../components/BookModal';
import { EventCard, formatRupees } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { EventItem, SearchFilterValues } from '../types';

const emptyFilters: SearchFilterValues = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

export function Dashboard() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<SearchFilterValues>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadAllEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.fetchEvents();
      setEvents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllEvents();
  }, [loadAllEvents]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const list = await api.searchEvents(filters);
      setEvents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(emptyFilters);
    loadAllEvents();
  };

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    const booking = await api.bookEvent(eventId, tickets);
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, seatsAvailable: ev.seatsAvailable - tickets }
          : ev
      )
    );
    setSelectedEvent(null);
    setSuccess(
      `Booked ${booking.tickets} ticket(s) for ${formatRupees(booking.totalPrice)}.`
    );
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
          <p className="text-sm text-slate-600">
            Discover and book seats for upcoming live experiences.
          </p>
        </div>
      </div>

      <SearchFilters
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
        loading={loading}
      />

      {success && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span>{success}</span>
          <Link to="/bookings" className="font-semibold underline">
            View My Bookings
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading upcoming events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          No upcoming events match your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={(ev) => {
                setSuccess(null);
                setSelectedEvent(ev);
              }}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onConfirm={handleConfirmBooking}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </section>
  );
}
