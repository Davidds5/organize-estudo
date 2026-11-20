'use client';

import React from 'react';

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-canvas animate-fade-in flex flex-col justify-between">
      {/* Top Navbar Placeholder */}
      <header className="sticky top-0 z-40 bg-card/95 border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl skeleton-shimmer" />
            <div className="w-32 h-5 rounded-lg skeleton-shimmer" />
          </div>
          <div className="hidden lg:flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-20 h-8 rounded-xl skeleton-shimmer" />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-24 h-8 rounded-xl skeleton-shimmer" />
            <div className="w-8 h-8 rounded-xl skeleton-shimmer" />
          </div>
        </div>
      </header>

      {/* Main Content Placeholder */}
      <main className="max-w-5xl mx-auto w-full px-3 sm:px-6 lg:px-8 pt-6 pb-20 space-y-6 sm:space-y-8">
        {/* Hero Card */}
        <div className="bg-card rounded-3xl p-6 sm:p-8 border border-surface-border shadow-xs space-y-4">
          <div className="w-48 h-5 rounded-lg skeleton-shimmer" />
          <div className="w-3/4 h-10 rounded-xl skeleton-shimmer" />
          <div className="w-1/2 h-4 rounded-lg skeleton-shimmer" />
          <div className="pt-2 flex gap-3">
            <div className="w-36 h-10 rounded-xl skeleton-shimmer" />
            <div className="w-28 h-10 rounded-xl skeleton-shimmer" />
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card rounded-2xl p-5 border border-surface-border shadow-xs space-y-3">
              <div className="w-24 h-4 rounded skeleton-shimmer" />
              <div className="w-16 h-8 rounded-lg skeleton-shimmer" />
              <div className="w-32 h-3 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>

        {/* List placeholder */}
        <div className="bg-card rounded-3xl p-6 border border-surface-border space-y-3">
          <div className="w-40 h-5 rounded skeleton-shimmer mb-4" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      </main>

      {/* Bottom bar on mobile */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-surface-border flex items-center justify-around px-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="w-10 h-10 rounded-xl skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}
