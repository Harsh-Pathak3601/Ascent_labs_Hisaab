import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/navbar/Navbar';

export const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4EEE5] text-[#352A28]">
      <Navbar mode="public" />
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
};
