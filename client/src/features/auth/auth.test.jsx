import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../../services/api';
import Login from '../../pages/Login';
import Register from '../../pages/Register';
import ProtectedRoute from './ProtectedRoute';
import { authReducer, clearAuthentication } from './authSlice';
import { authApi } from './authApi';
import { bootstrapAuthentication } from './AuthBootstrap';

function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      [api.reducerPath]: api.reducer
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware)
  });
}

function renderWithStore(element, store = createTestStore(), initialEntries = ['/']) {
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={initialEntries}>{element}</MemoryRouter>
      </Provider>
    )
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

describe('authentication frontend', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('registration form validates required fields accessibly', async () => {
    renderWithStore(<Register />);

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/at least 12 characters/i)).toBeInTheDocument();
  });

  test('login form reports invalid input without sending a request', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    renderWithStore(<Login />);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByText(/email address/i)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('successful login updates only in-memory authenticated state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      success: true,
      data: { user: { id: 'user-1', name: 'Candidate', role: 'candidate' } },
      meta: {}
    })));
    const store = createTestStore();

    await store.dispatch(authApi.endpoints.login.initiate({
      email: 'candidate@example.com',
      password: 'secure testing password'
    })).unwrap();

    expect(store.getState().auth).toMatchObject({
      status: 'authenticated',
      user: { id: 'user-1', role: 'candidate' }
    });
  });

  test('failed login feedback is displayed to the user', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      success: false,
      error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect', details: [] }
    }, 401)));
    renderWithStore(<Login />);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'candidate@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/email or password is incorrect/i);
  });

  test('protected routes redirect guests and preserve the return location', async () => {
    const store = createTestStore();
    store.dispatch(clearAuthentication());
    renderWithStore(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/private" element={<p>Private content</p>} />
        </Route>
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>,
      store,
      ['/private']
    );

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Private content')).not.toBeInTheDocument();
  });

  test('authentication bootstrap resolves current user and handles refresh failure', async () => {
    const user = { id: 'user-2', name: 'Candidate', role: 'candidate' };
    const fetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: 'signed-csrf' }, meta: {} }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { user }, meta: {} }))
      .mockResolvedValueOnce(jsonResponse({
        success: false,
        error: { code: 'INVALID_SESSION', message: 'Authentication session is invalid or expired', details: [] }
      }, 401))
      .mockResolvedValueOnce(jsonResponse({
        success: false,
        error: { code: 'INVALID_SESSION', message: 'Authentication session is invalid or expired', details: [] }
      }, 401));
    vi.stubGlobal('fetch', fetch);
    const authenticatedStore = createTestStore();
    await bootstrapAuthentication(authenticatedStore.dispatch);
    expect(authenticatedStore.getState().auth).toMatchObject({
      status: 'authenticated',
      user
    });

    const expiredStore = createTestStore();
    fetch
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: 'signed-csrf' }, meta: {} }))
      .mockResolvedValueOnce(jsonResponse({
        success: false,
        error: { code: 'INVALID_ACCESS_TOKEN', message: 'Authentication token is invalid or expired', details: [] }
      }, 401))
      .mockResolvedValueOnce(jsonResponse({
        success: false,
        error: { code: 'INVALID_SESSION', message: 'Authentication session is invalid or expired', details: [] }
      }, 401));
    await bootstrapAuthentication(expiredStore.dispatch);
    await waitFor(() => {
      expect(expiredStore.getState().auth.status).toBe('unauthenticated');
    });
    expect(expiredStore.getState().auth.user).toBeNull();
  });

  test('logout clears the authenticated user state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      success: true,
      data: { loggedOut: true },
      meta: {}
    })));
    const store = createTestStore();
    store.dispatch({ type: 'auth/setAuthenticated', payload: { id: 'user-3' } });

    await store.dispatch(authApi.endpoints.logout.initiate()).unwrap();

    expect(store.getState().auth).toMatchObject({ status: 'unauthenticated', user: null });
  });
});
