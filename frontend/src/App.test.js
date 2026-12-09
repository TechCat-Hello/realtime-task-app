import { render, screen } from '@testing-library/react';
import App from './App';

// App picks the screen from localStorage, so a clean store must land on the
// login form rather than the task board.
beforeEach(() => {
  localStorage.clear();
});

test('shows the login form when no token is stored', () => {
  render(<App />);

  expect(screen.getByRole('button', { name: 'ログイン' })).toBeInTheDocument();
});

test('skips the login form when a token is stored', () => {
  localStorage.setItem('accessToken', 'stored-token');

  render(<App />);

  expect(screen.queryByRole('button', { name: 'ログイン' })).not.toBeInTheDocument();
});
