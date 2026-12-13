import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { EventItem } from '../types';

const baseEvent: EventItem = {
  id: 1,
  code: 'MUS-101',
  name: 'Rock Concert',
  venue: 'City Arena',
  category: 'Music',
  dateTime: new Date(Date.now() + 24 * 3600_000).toISOString(),
  price: 500,
  seatsAvailable: 20,
};

describe('EventCard Book button states', () => {
  it('enables Book button for upcoming event with seats available', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} onBook={onBook} />);

    const button = screen.getByRole('button', { name: 'Book' });
    expect(button).toBeEnabled();

    await user.click(button);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables button with "Sold out" when seatsAvailable is 0', () => {
    render(
      <EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBook={vi.fn()} />
    );

    const button = screen.getByRole('button', { name: 'Sold out' });
    expect(button).toBeDisabled();
  });

  it('disables button with "Started" when event dateTime is in the past', () => {
    render(
      <EventCard
        event={{
          ...baseEvent,
          dateTime: new Date(Date.now() - 3600_000).toISOString(),
          seatsAvailable: 10,
        }}
        onBook={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: 'Started' });
    expect(button).toBeDisabled();
  });
});

describe('BookModal', () => {
  it('updates total price as ticket count changes and submits booking', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookModal event={baseEvent} onConfirm={onConfirm} onClose={vi.fn()} />);

    expect(screen.getAllByText('₹500.00')).toHaveLength(2);

    const input = screen.getByLabelText('Number of Tickets');
    await user.clear(input);
    await user.type(input, '3');

    expect(screen.getByText('₹1500.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirm Booking' }));
    expect(onConfirm).toHaveBeenCalledWith(1, 3);
  });
});
