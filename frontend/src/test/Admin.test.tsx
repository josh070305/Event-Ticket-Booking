import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import { Admin } from '../pages/Admin';
import { EventItem } from '../types';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      fetchEvents: vi.fn(),
      deleteEvent: vi.fn(),
    },
  };
});

describe('Admin event management', () => {
  const sampleEvent: EventItem = {
    id: 1,
    code: 'ADM-01',
    name: 'Tech Expo',
    venue: 'Hall 1',
    category: 'Tech',
    dateTime: new Date(Date.now() + 86400_000).toISOString(),
    price: 999,
    seatsAvailable: 50,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires confirmation before deleting an event', async () => {
    vi.mocked(api.fetchEvents).mockResolvedValue([sampleEvent]);
    vi.mocked(api.deleteEvent).mockResolvedValue(undefined);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Admin />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Tech Expo')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(api.deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete Event' }));
    await waitFor(() => {
      expect(api.deleteEvent).toHaveBeenCalledWith(1);
    });
  });
});
