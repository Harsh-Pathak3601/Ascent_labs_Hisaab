import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/navbar/Navbar';
import { useAuth } from '../context/AuthContext';

export const AppLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4EEE5] text-[#352A28]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#702C43] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-editorial italic text-lg text-[#352A28]/75">
            Opening your ledger...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EEE5] text-[#352A28]">
      <Navbar mode="app" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <Outlet />
      </main>
      <footer className="border-t border-[#352A28]/10 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#352A28]/60">
          <span className="font-editorial italic text-sm text-[#352A28]/80">
            HISAAB — Every shared rupee, accounted with grace.
          </span>
          <span className="font-ledger">INR (₹)</span>
        </div>
      </footer>
    </div>
  );
};
