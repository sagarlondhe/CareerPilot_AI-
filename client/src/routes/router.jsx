import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Dashboard from '../pages/Dashboard';
import NotFound from '../pages/NotFound';
import ErrorBoundary from '../components/ErrorBoundary';
import GuestOnlyRoute from '../features/auth/GuestOnlyRoute';
import ProtectedRoute from '../features/auth/ProtectedRoute';
import Profile from '../pages/Profile';
import Resumes from '../pages/Resumes';

const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorBoundary />,
    children: [
      {
        element: <GuestOnlyRoute />,
        children: [
          {
            path: '/login',
            element: <Suspense fallback={<p role="status" className="p-6 text-slate-600">Loading sign-in…</p>}><Login /></Suspense>
          },
          {
            path: '/register',
            element: <Suspense fallback={<p role="status" className="p-6 text-slate-600">Loading registration…</p>}><Register /></Suspense>
          }
        ]
      },
      {
        element: <ProtectedRoute />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: '/profile', element: <Profile /> },
          { path: '/resumes', element: <Resumes /> }
        ]
      },
      { path: '*', element: <NotFound /> }
    ]
  }
]);
