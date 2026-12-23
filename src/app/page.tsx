'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  FileText,
  Mic,
  Image as ImageIcon,
  Languages,
  MapPin,
  ArrowRight,
  Search,
  ShieldAlert,
  CheckCircle2,
  Briefcase,
  BarChart3,
  FilePlus2,
  Layers,
} from 'lucide-react';
import { MODULES_CATALOG, ModuleSpec } from '@/lib/modules-catalog';

interface SummaryStats {
  total: string;
  critical_count: string;
  resolved_count: string;
  avg_satisfaction: string;
}

export default function HomePage() {
  const router = useRouter();
  const [refSearch, setRefSearch] = useState('');
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [activeCat, setActiveCat] = useState<string>('ALL');

  useEffect(() => {
    fetch('/api/analytics')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.summary) setStats(d.summary);
      })
      .catch(() => {});
  }, []);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (refSearch.trim()) {
      router.push(`/track/${encodeURIComponent(refSearch.trim())}`);
    }
  };

  const filteredModules: ModuleSpec[] =
    activeCat === 'ALL'
      ? MODULES_CATALOG
      : MODULES_CATALOG.filter((m) => m.category === activeCat);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-10 lg:p-12 text-white shadow-xl">
        <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              24-Module AI, ML &amp; Multilingual NLP Platform
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl leading-tight">
              AI Petition &amp; Citizen Grievance Triage Engine
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
              Submit grievances via text, voice, PDF, Word, or image in Indian languages.
              Our AI engine automatically classifies departments, scores public-impact urgency,
              clusters duplicate incidents, screens image evidence, and maps hotspots in real time.
            </p>

            {/* Quick CTA Buttons */}
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/citizen"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-400 transition"
              >
                <FilePlus2 className="h-4 w-4" />
                Submit a Petition
              </Link>
              <Link
                href="/officer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
              >
                <Briefcase className="h-4 w-4" />
                Officer Workbench
              </Link>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
              >
                <BarChart3 className="h-4 w-4" />
                GIS &amp; Analytics
              </Link>
            </div>
          </div>

          {/* Right Panel: Quick Petition Tracker + Live Stats */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
              <h2 className="text-sm font-semibold text-indigo-200 uppercase tracking-wider">
                Real-Time Petition Tracker
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Enter your Petition Reference ID (e.g., <code className="text-white">PET-2026-1001</code>)
              </p>
              <form onSubmit={handleTrackSubmit} className="mt-3 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={refSearch}
                    onChange={(e) => setRefSearch(e.target.value)}
                    placeholder="PET-2026-1001"
                    className="w-full rounded-xl border border-white/20 bg-slate-950/60 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-400 focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
                >
                  Track
                </button>
              </form>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-slate-400">Live Petitions</div>
                <div className="mt-1 text-2xl font-bold">{stats?.total ?? '—'}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-slate-400">Critical Flagged</div>
                <div className="mt-1 text-2xl font-bold text-rose-400">
                  {stats?.critical_count ?? '—'}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-slate-400">Resolved Cases</div>
                <div className="mt-1 text-2xl font-bold text-emerald-400">
                  {stats?.resolved_count ?? '—'}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-slate-400">Satisfaction Score</div>
                <div className="mt-1 text-2xl font-bold text-amber-300">
                  {stats?.avg_satisfaction ? `${stats.avg_satisfaction}/5` : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { icon: FileText, title: 'Multimodal Input', desc: 'Text, PDF, Word (.docx)' },
          { icon: Mic, title: 'Voice Grievance', desc: 'Live speech-to-text & audio' },
          { icon: ImageIcon, title: 'Evidence Screening', desc: 'Quality & duplicate check' },
          { icon: Languages, title: 'Indic Multilingual', desc: 'Hindi, Tamil, Telugu & more' },
          { icon: MapPin, title: 'GIS Hotspot Map', desc: 'Ward-level OpenStreetMap' },
        ].map((cap) => {
          const Icon = cap.icon;
          return (
            <div
              key={cap.title}
              className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">{cap.title}</div>
                <div className="text-xs text-slate-500">{cap.desc}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3 Role Portals */}
      <section className="grid gap-6 md:grid-cols-3">
        <Link
          href="/citizen"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              Citizens
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-indigo-600 transition" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">Citizen Submission &amp; Tracking</h3>
          <p className="mt-2 text-sm text-slate-600">
            Create petitions with AI clarification prompts, get an instant QR code, track status
            updates, confirm resolution, and rate satisfaction.
          </p>
        </Link>

        <Link
          href="/officer"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              Government Officers
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-indigo-600 transition" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">Officer Triage Workbench</h3>
          <p className="mt-2 text-sm text-slate-600">
            Review prioritized queues, inspect AI action plans and historical resolutions, verify
            image screening, and calibrate AI predictions.
          </p>
        </Link>

        <Link
          href="/admin"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              Administrators
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-indigo-600 transition" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">Analytics, GIS &amp; Export</h3>
          <p className="mt-2 text-sm text-slate-600">
            Monitor department SLAs, delay-risk alerts, incident clusters, interactive GIS complaint
            maps, and export CSV/JSON reports.
          </p>
        </Link>
      </section>

      {/* 24 Modules Explorer */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
              <Layers className="h-4 w-4" />
              Complete System Architecture
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">
              24 Integrated Project Modules
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'Core', 'Intelligence', 'Citizen Experience', 'Analytics'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCat(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeCat === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredModules.map((mod) => (
            <Link
              key={mod.id}
              href={mod.route}
              className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/30 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    MODULE {mod.number}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {mod.category}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900">{mod.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{mod.summary}</p>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-indigo-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Active in {mod.route}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
