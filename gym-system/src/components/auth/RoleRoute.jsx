import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import useAuth from '../../hooks/useAuth';

const RoleRoute = ({ allowedRoles }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-zinc-400 gap-3">
        <Loader2 className="animate-spin text-red-600" size={24} />
        <span className="text-sm font-medium">Checking permissions...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-600/10 border border-red-600/30 flex items-center justify-center text-red-500">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-2xl font-black uppercase italic">Access Denied</h2>
          <p className="text-sm text-zinc-400">
            Your account role (<span className="text-white font-semibold">{user.role || 'member'}</span>) does not have permission to view this page.
          </p>
          <div className="pt-2">
            <Link
              to="/dashboard"
              className="inline-block bg-red-600 hover:bg-red-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};

export default RoleRoute;
