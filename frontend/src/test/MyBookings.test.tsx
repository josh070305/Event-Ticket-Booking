import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import { MyBookings } from '../pages/MyBookings';
import { BookingWithEvent } from '../types';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      fetchMyBookings: vi.fn(),
      cancelBooking: vi.fn(),
    },
  };
});

describe('MyBookings Cancel button visibility', () => {
  const futureDate = new Date(Date.now() + 48 * 3600_000).toISOString();
  const pastDate = new Date(Date.now() - 3600_000).toISOString();

  const mockBookings: BookingWithEvent[] = [
    {
      id: 1,
      userId: 10,
      eventId: 100,
      tickets: 2,
      totalPrice: 1000,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      event: {
        id: 100,
        code: 'UP-1',
        name: 'Upcoming Confirmed Show',
        venue: 'Main Hall',
        category: 'Music',
        dateTime: futureDate,
        price: 500,
        seatsAvailable: 10,
      },
    },
    {
      id: 2,
      userId: 10,
      eventId: 101,
      tickets: 1,
      totalPrice: 300,
      bookedAt: new Date().toISOString(),
      status: 'cancelled',
      event: {
        id: 101,
        code: 'CAN-1',
        name: 'Already Cancelled Show',
        venue: 'Club B',
        category: 'Comedy',
        dateTime: futureDate,
        price: 300,
        seatsAvailable: 20,
      },
    },
    {
      id: 3,
      userId: 10,
      eventId: 102,
      tickets: 1,
      totalPrice: 400,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      event: {
        id: 102,
        code: 'PAST-1',
        name: 'Started Show',
        venue: 'Arena',
        category: 'Sports',
        dateTime: pastDate,
        price: 400,
        seatsAvailable: 5,
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Cancel button only for confirmed upcoming bookings and updates after cancelling', async () => {
    vi.mocked(api.fetchMyBookings).mockResolvedValue(mockBookings);
    vi.mocked(api.cancelBooking).mockResolvedValue({
      ...mockBookings[0],
      status: 'cancelled',
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <MyBookings />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Upcoming Confirmed Show')).toBeInTheDocument();
    });

    expect(screen.getByText('Already Cancelled Show')).toBeInTheDocument();
    expect(screen.getByText('Started Show')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel' });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(api.cancelBooking).toHaveBeenCalledWith(1);
    });
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });
});
