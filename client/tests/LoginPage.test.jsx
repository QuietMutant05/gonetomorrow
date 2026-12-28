import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { api, ApiError } from '../src/api.js';
import { AuthProvider } from '../src/AuthContext.jsx';
import { LoginPage } from '../src/pages/LoginPage.jsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('shows the message when the log-in is refused', async () => {
  vi.spyOn(api, 'login').mockRejectedValue(new ApiError('Wrong email or password', 401));
  render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

  expect(await screen.findByText('Wrong email or password')).toBeTruthy();
});
