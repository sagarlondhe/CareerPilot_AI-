import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { authApi } from './authApi';
import { clearAuthentication, setAuthStatus, setCsrfToken } from './authSlice';

export async function bootstrapAuthentication(dispatch) {
  dispatch(setAuthStatus('loading'));
  try {
    const csrf = await dispatch(authApi.endpoints.getCsrf.initiate(undefined, { forceRefetch: true })).unwrap();
    dispatch(setCsrfToken(csrf.data.csrfToken));
    await dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true })).unwrap();
  } catch (error) {
    if (error?.status === 401) {
      dispatch(clearAuthentication());
    } else {
      dispatch(setAuthStatus('error'));
    }
  }
}

export default function AuthBootstrap({ children }) {
  const dispatch = useDispatch();

  useEffect(() => {
    bootstrapAuthentication(dispatch);
  }, [dispatch]);

  return children;
}
