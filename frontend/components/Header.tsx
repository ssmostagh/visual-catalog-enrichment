"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';

export const Header = () => {
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;

  return (
    <nav className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-500">
              Visual Catalog Enrichment Accelerator
            </h1>
            <span className="hidden md:inline text-xs text-gray-500 dark:text-gray-500 border-l border-gray-300 dark:border-gray-600 pl-4">
              Built by @mostaghim
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden md:flex space-x-1">
              <Link
                href="/"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/')
                    ? 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
              >
                Home
              </Link>
              <Link
                href="/workflows/batch"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/workflows/batch')
                    ? 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
              >
                Batch Enrichment
              </Link>
              <Link
                href="/workflows/vto"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/workflows/vto')
                    ? 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
              >
                Virtual Try-On
              </Link>
              <Link
                href="/workflows/glam"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/workflows/glam')
                    ? 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
              >
                Virtual Makeup
              </Link>
              <Link
                href="/workflows/fabrication"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/workflows/fabrication')
                    ? 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
              >
                Refabrication
              </Link>
              <Link
                href="/workflows/accessorization"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/workflows/accessorization')
                    ? 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
              >
                Accessorization
              </Link>
            </div>

            <div className="pl-4 border-l border-gray-200 dark:border-gray-700">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
