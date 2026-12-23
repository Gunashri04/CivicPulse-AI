'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, QrCode, ArrowRight } from 'lucide-react';

export default function TrackLandingPage() {
  const router = useRouter();
  const [refId, setRefId] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (refId.trim()) {
      router.push(`/track/${encodeURIComponent(refId.trim())}`);
    }
  };

  const quickRefs = [
    'PET-2026-1001',
    'PET-2026-1002',
    'PET-2026-1003',
    'PET-2026-1004',
    'PET-2026-1005',
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <QrCode className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Real-Time Petition Status Tracker
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter your unique Petition Reference ID or scan your receipt QR code to view live
            status, department routing, and resolution timeline.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={refId}
              onChange={(e) => setRefId(e.target.value)}
              placeholder="Enter Reference ID (e.g. PET-2026-1001)"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Track Petition <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="pt-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Sample Seeded Reference IDs
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {quickRefs.map((r) => (
              <Link
                key={r}
                href={`/track/${r}`}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                {r}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
