import {
  AuthResponse,
  BookingItem,
  BookingWithEvent,
  EventFormInput,
  EventItem,
  SearchFilterValues,
} from '../types';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

const TOKEN_KEY = 'etb_token';
const USER_KEY = 'etb_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAuth(token: string, userJson: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, userJson);
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUserJson(): string | null {
  return localStorage.getItem(USER_KEY);
}

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      data?.error?.message || `Request failed with status ${res.status}`;
    if (res.status === 401 && !path.startsWith('/api/auth/')) {
      clearStoredAuth();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export const api = {
  login(email: string, password: string): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register(name: string, email: string, password: string): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  async fetchEvents(): Promise<EventItem[]> {
    const data = await requestJson<{ events: EventItem[] }>('/api/events');
    return data.events;
  },

  async searchEvents(filters: Partial<SearchFilterValues>): Promise<EventItem[]> {
    const params = new URLSearchParams();
    if (filters.name?.trim()) params.set('name', filters.name.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.from) params.set('from', new Date(filters.from).toISOString());
    if (filters.to) params.set('to', new Date(filters.to).toISOString());
    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      params.set('minPrice', filters.minPrice);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      params.set('maxPrice', filters.maxPrice);
    }
    const query = params.toString();
    const path = query ? `/api/events/search?${query}` : '/api/events';
    const data = await requestJson<{ events: EventItem[] }>(path);
    return data.events;
  },

  async createEvent(input: EventFormInput): Promise<EventItem> {
    const data = await requestJson<{ event: EventItem }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return data.event;
  },

  async updateEvent(id: number, input: Partial<EventFormInput>): Promise<EventItem> {
    const data = await requestJson<{ event: EventItem }>(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    return data.event;
  },

  async deleteEvent(id: number): Promise<void> {
    await requestJson<{ message: string }>(`/api/events/${id}`, {
      method: 'DELETE',
    });
  },

  async addEventSeats(id: number, seats: number): Promise<EventItem> {
    const data = await requestJson<{ event: EventItem }>(`/api/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
    return data.event;
  },

  async bookEvent(id: number, tickets: number): Promise<BookingItem> {
    const data = await requestJson<{ booking: BookingItem }>(`/api/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
    return data.booking;
  },

  async fetchMyBookings(): Promise<BookingWithEvent[]> {
    const data = await requestJson<{ bookings: BookingWithEvent[] }>('/api/bookings/me');
    return data.bookings;
  },

  async cancelBooking(id: number): Promise<BookingItem> {
    const data = await requestJson<{ booking: BookingItem }>(`/api/bookings/${id}/cancel`, {
      method: 'POST',
    });
    return data.booking;
  },
};
