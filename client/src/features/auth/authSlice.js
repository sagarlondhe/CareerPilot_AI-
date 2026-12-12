import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: null,
  csrfToken: null,
  status: 'loading'
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCsrfToken(state, action) {
      state.csrfToken = action.payload;
    },
    setAuthenticated(state, action) {
      state.user = action.payload;
      state.status = 'authenticated';
    },
    setAuthStatus(state, action) {
      state.status = action.payload;
    },
    clearAuthentication(state) {
      state.user = null;
      state.status = 'unauthenticated';
    }
  }
});

export const {
  clearAuthentication,
  setAuthenticated,
  setAuthStatus,
  setCsrfToken
} = authSlice.actions;
export const authReducer = authSlice.reducer;
