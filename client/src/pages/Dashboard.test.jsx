import { render, screen } from '@testing-library/react';
import { test, expect } from 'vitest';
import Dashboard from './Dashboard';

test('renders the foundation dashboard', () => {
  render(<Dashboard />);
  expect(screen.getByRole('heading', { name: /careerpilot dashboard/i })).toBeInTheDocument();
});
