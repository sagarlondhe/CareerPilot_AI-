import { createBrowserRouter } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Dashboard from '../pages/Dashboard';
import NotFound from '../pages/NotFound';
import ErrorBoundary from '../components/ErrorBoundary';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorBoundary />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: '*', element: <NotFound /> }
    ]
  }
]);
