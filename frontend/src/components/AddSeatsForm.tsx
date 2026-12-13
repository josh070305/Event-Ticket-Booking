import React, { useState } from 'react';

interface AddSeatsFormProps {
  eventId: number;
  eventName: string;
  onAddSeats: (eventId: number, seats: number) => Promise<void>;
}

export function AddSeatsForm({ eventId, eventName, onAddSeats }: AddSeatsFormProps) {
  const [seats, setSeats] = useState('10');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const count = Number(seats);
    if (!Number.isInteger(count) || count < 1) {
      return;
    }
    setSubmitting(true);
    try {
      await onAddSeats(eventId, count);
      setSeats('10');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <label htmlFor={`add-seats-${eventId}`} className="sr-only">
        Add seats for {eventName}
      </label>
      <input
        id={`add-seats-${eventId}`}
        type="number"
        min={1}
        step={1}
        value={seats}
        onChange={(e) => setSeats(e.target.value)}
        className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
      />
      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {submitting ? 'Adding...' : '+ Add Seats'}
      </button>
    </form>
  );
}
