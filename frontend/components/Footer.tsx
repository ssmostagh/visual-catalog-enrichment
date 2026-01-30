"use client";

import React from 'react';

export const Footer = () => {
  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-gray-800 py-4 flex-shrink-0 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Powered by Gemini
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-600">
          Google Cloud AI Accelerators
        </p>
      </div>
    </footer>
  );
};
