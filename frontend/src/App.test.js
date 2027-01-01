import { render, screen } from '@testing-library/react';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import App from './App';

jest.mock('./TaskList', () => () => <div>task board</div>);

let axiosMock;

beforeEach(() => {
  axiosMock = new MockAdapter(axios);
  localStorage.clear();
});

afterEach(() => {
  axiosMock.restore();
});

test('shows the login form without calling the API on a first visit', () => {
  render(<App />);

  expect(screen.getByRole('button', { name: 'ログイン' })).toBeInTheDocument();
  expect(axiosMock.history.post).toHaveLength(0);
});

test('restores the session from the cookie after a reload', async () => {
  localStorage.setItem('username', 'demo');
  axiosMock.onPost('/api/token/refresh/').reply(200, { access: 'new-access' });

  render(<App />);

  expect(await screen.findByText('task board')).toBeInTheDocument();
});

test('falls back to the login form when the cookie has expired', async () => {
  localStorage.setItem('username', 'demo');
  axiosMock.onPost('/api/token/refresh/').reply(401);

  render(<App />);

  expect(await screen.findByRole('button', { name: 'ログイン' })).toBeInTheDocument();
});
