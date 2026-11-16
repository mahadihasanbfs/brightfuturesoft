import { createBrowserRouter, Navigate } from 'react-router-dom';
import Dashboard from '../../layout/Dashboard';
import { dashboardRouter } from './DashboardRouter';
import SignIn from '../../component/Form/SignIn/SignIn';
import ForgetPass from '../../component/Form/Password/ForgetPass';
import ResetPassword from '../../component/Form/Password/ResetPassword';

// Route table for the Android / iOS app: dashboard only. Every public page opens the dashboard instead.
const home = <Navigate to="/dashboard/home" replace />;

export const appRoute = createBrowserRouter([
      { path: '/', element: home },
      { path: '/sign_in', element: <div className="min-h-[100dvh] bg-white"><SignIn /></div> },
      { path: '/forget-password', element: <div className="min-h-[100dvh] bg-white"><ForgetPass /></div> },
      { path: '/reset-password', element: <div className="min-h-[100dvh] bg-white"><ResetPassword /></div> },
      { path: '/dashboard', element: <Dashboard />, children: dashboardRouter },
      { path: '*', element: home },
]);
