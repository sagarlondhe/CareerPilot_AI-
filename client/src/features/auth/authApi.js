import { api } from '../../services/api';
import {
  clearAuthentication,
  setAuthenticated,
  setCsrfToken
} from './authSlice';

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    getCsrf: build.query({
      query: () => 'auth/csrf',
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCsrfToken(data.data.csrfToken));
        } catch {
          dispatch(clearAuthentication());
        }
      }
    }),
    getMe: build.query({
      query: () => 'auth/me',
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthenticated(data.data.user));
        } catch {
          // Bootstrap owns the unauthenticated/error transition.
        }
      }
    }),
    register: build.mutation({
      query: (body) => ({ url: 'auth/register', method: 'POST', body })
    }),
    login: build.mutation({
      query: (body) => ({ url: 'auth/login', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthenticated(data.data.user));
        } catch {
          dispatch(clearAuthentication());
        }
      }
    }),
    logout: build.mutation({
      query: () => ({ url: 'auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          // Local auth state is cleared even when the network is unavailable.
        } finally {
          dispatch(clearAuthentication());
          dispatch(api.util.resetApiState());
        }
      }
    }),
    logoutAll: build.mutation({
      query: () => ({ url: 'auth/logout-all', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          // Local auth state is cleared even when the network is unavailable.
        } finally {
          dispatch(clearAuthentication());
          dispatch(api.util.resetApiState());
        }
      }
    })
  })
});

export const {
  useGetCsrfQuery,
  useGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useLogoutAllMutation,
  useRegisterMutation
} = authApi;
