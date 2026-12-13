import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { AddSeatsForm } from '../components/AddSeatsForm';
import { formatRupees } from '../components/EventCard';
import { EventForm } from '../components/EventForm';
import { EventFormInput, EventItem } from '../types';

export function Admin() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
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
    loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (data: EventFormInput, editingId?: number) => {
    setError(null);
    setSuccess(null);
    if (editingId) {
      await api.updateEvent(editingId, data);
      setEditingEvent(null);
      setSuccess(`Updated event ${data.code}.`);
    } else {
      await api.createEvent(data);
      setSuccess(`Created event ${data.code}.`);
    }
    await loadEvents();
  };

  const handleDelete = async (event: EventItem) => {
    setError(null);
    setSuccess(null);
    try {
      await api.deleteEvent(event.id);
      setConfirmDelete(null);
      setSuccess(`Deleted event ${event.code}.`);
      await loadEvents();
    } catch (err) {
      setConfirmDelete(null);
      setError(err instanceof Error ? err.message : 'Could not delete event');
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    setError(null);
    setSuccess(null);
    try {
      const updated = await api.addEventSeats(eventId, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      setSuccess(`Added ${seats} seat(s) to ${updated.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Event Management</h1>
        <p className="text-sm text-slate-600">
          Create, update, delete events, and manage seat inventory.
        </p>
      </div>

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {success}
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

      <EventForm
        editingEvent={editingEvent}
        onSubmit={handleSaveEvent}
        onCancelEdit={() => setEditingEvent(null)}
      />

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="confirm-delete-title" className="text-lg font-bold text-slate-900">
              Confirm Delete
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete <strong>{confirmDelete.name}</strong> (
              {confirmDelete.code})? Events with confirmed bookings cannot be deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDelete)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Manage Upcoming Events</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No upcoming events found.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-700">
                      {event.code}
                    </span>
                    <h3 className="font-semibold text-slate-900">{event.name}</h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {event.category}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {event.venue} &middot; {new Date(event.dateTime).toLocaleString()} &middot;{' '}
                    {formatRupees(event.price)} &middot;{' '}
                    <strong>{event.seatsAvailable} seats</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <AddSeatsForm
                    eventId={event.id}
                    eventName={event.name}
                    onAddSeats={handleAddSeats}
                  />
                  <button
                    type="button"
                    onClick={() => setEditingEvent(event)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(event)}
                    className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
