import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function formatRupees(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  let buttonLabel = 'Book';
  if (hasStarted) {
    buttonLabel = 'Started';
  } else if (isSoldOut) {
    buttonLabel = 'Sold out';
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-500">{event.code}</span>
        </div>

        <h3 className="text-lg font-semibold text-slate-900">{event.name}</h3>
        <p className="mt-1 text-sm text-slate-600">{event.venue}</p>

        <dl className="mt-4 space-y-1.5 text-sm text-slate-600">
          <div className="flex justify-between">
            <dt className="text-slate-500">Date &amp; Time</dt>
            <dd className="font-medium text-slate-800">
              {new Date(event.dateTime).toLocaleString()}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Price</dt>
            <dd className="font-semibold text-slate-900">{formatRupees(event.price)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Seats Left</dt>
            <dd
              className={`font-medium ${
                isSoldOut ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {event.seatsAvailable}
            </dd>
          </div>
        </dl>
      </div>

      <button
        type="button"
        disabled={isDisabled}
        onClick={() => onBook(event)}
        className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
          isDisabled
            ? 'cursor-not-allowed bg-slate-200 text-slate-500'
            : 'bg-indigo-600 text-white hover:bg-indigo-700'
        }`}
      >
        {buttonLabel}
      </button>
    </article>
  );
}
