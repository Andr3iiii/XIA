import React from 'react';

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      <div className="h-1.5 w-full bg-gradient-to-r from-red-900 via-red-700 to-amber-500" />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        {children}
      </main>
    </div>
  );
};
