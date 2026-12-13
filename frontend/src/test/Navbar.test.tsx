import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Navbar } from '../components/Navbar';
import { AuthContext, AuthContextValue } from '../context/AuthContext';

function renderNavbarWithAuth(authOverrides: Partial<AuthContextValue>) {
  const value: AuthContextValue = {
    user: null,
    token: null,
    isAuthenticated: false,
    loginWithPayload: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  };

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={value}>
        <Navbar />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('Navbar role-based navigation', () => {
  it('hides Admin link from normal USER role', () => {
    renderNavbarWithAuth({
      isAuthenticated: true,
      token: 'user-token',
      user: { id: 1, name: 'Regular User', email: 'user@example.com', role: 'USER' },
    });

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('shows Admin link to ADMIN role', () => {
    renderNavbarWithAuth({
      isAuthenticated: true,
      token: 'admin-token',
      user: { id: 2, name: 'Admin User', email: 'admin@example.com', role: 'ADMIN' },
    });

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument();
  });
});
