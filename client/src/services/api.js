import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { clearAuthentication } from '../features/auth/authSlice';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.MODE === 'test'
    ? 'http://localhost:5000/api/v1'
    : import.meta.env.VITE_API_BASE_URL || '/api/v1',
  credentials: 'include',
  prepareHeaders(headers, { getState }) {
    const csrfToken = getState().auth?.csrfToken;
    if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
    return headers;
  }
});

const noRefreshEndpoints = new Set([
  'getCsrf',
  'register',
  'login',
  'refresh',
  'logout',
  'logoutAll'
]);
let refreshRequest;

async function baseQueryWithReauth(args, apiContext, extraOptions) {
  const result = await rawBaseQuery(args, apiContext, extraOptions);
  if (result.error?.status !== 401 || noRefreshEndpoints.has(apiContext.endpoint)) {
    return result;
  }

  if (!refreshRequest) {
    refreshRequest = rawBaseQuery(
      { url: 'auth/refresh', method: 'POST' },
      apiContext,
      extraOptions
    ).finally(() => {
      refreshRequest = undefined;
    });
  }

  const refreshResult = await refreshRequest;
  if (refreshResult.error) {
    apiContext.dispatch(clearAuthentication());
    return refreshResult;
  }
  return rawBaseQuery(args, apiContext, extraOptions);
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['CareerProfile', 'Resume'],
  endpoints: () => ({})
});
