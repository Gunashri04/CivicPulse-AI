'use client';

import React, { useEffect, useState } from 'react';
import {
  Download,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Star,
  Layers,
  Clock,
  BarChart3,
} from 'lucide-react';
import GisMap, { GisMapPoint } from '@/components/GisMap';

interface AnalyticsPayload {
  summary: {
    total: string;
    critical_count: string;
    resolved_count: string;
    high_delay_risk: string;
    avg_priority: string;
    avg_satisfaction: string;
    avg_est_hours: string;
  };
  byDepartment: Array<{
    code: string;
    name: string;
    sla_hours: number;
    total: number;
    resolved: number;
    high_priority: number;
    avg_rating: number;
  }>;
  byStatus: Array<{ status: string; count: number }>;
  byUrgency: Array<{ urgency: string; count: number }>;
  byLanguage: Array<{ language: string; count: number }>;
  mapPoints: GisMapPoint[];
  incidents: Array<{
    id: string;
    title: string;
    department_code: string;
    location_text: string;
    ward: string;
    complaint_count: number;
    severity_score: number;
    status: string;
  }>;
  officerCalibrations: number;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/analytics')
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d?.summary) {
          throw new Error(d?.error || 'Failed to load analytics');
        }
        setData(d);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load analytics');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-slate-500">
        Loading Administrator Analytics &amp; GIS Map...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800 space-y-2">
          <AlertTriangle className="mx-auto h-6 w-6 text-rose-600" />
          <div className="font-semibold">Unable to load Administrator Analytics</div>
          <p className="text-xs text-rose-700">
            {error || 'Analytics data is unavailable.'} Make sure PostgreSQL is configured in{' '}
            <code>.env.local</code> and the database schema is initialized.
          </p>
        </div>
      </div>
    );
  }

  const totalNum = Math.max(1, parseInt(data.summary.total || '1', 10));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Export */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Administrator Analytics &amp; GIS Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Departmental SLA performance, incident clusters, delay predictions, and OpenStreetMap GIS hotspots.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/reports/export?format=csv"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" /> Export CSV Report
          </a>
          <a
            href="/api/reports/export?format=json"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Export JSON
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <BarChart3 className="h-3.5 w-3.5 text-indigo-600" /> Total Petitions
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">{data.summary.total}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> Critical Cases
          </div>
          <div className="mt-1.5 text-2xl font-bold text-rose-600">{data.summary.critical_count}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Resolved
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600">{data.summary.resolved_count}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-amber-600" /> High Delay Risk
          </div>
          <div className="mt-1.5 text-2xl font-bold text-amber-600">{data.summary.high_delay_risk}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-amber-500" /> Avg Satisfaction
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {data.summary.avg_satisfaction}/5
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 text-indigo-600" /> AI Calibrations
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">{data.officerCalibrations}</div>
        </div>
      </div>

      {/* GIS Map + Incident Clusters */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-indigo-600" />
              GIS Grievance Hotspot Map (Leaflet + OpenStreetMap)
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Critical
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> High
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Medium
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-green-600" /> Low
              </span>
            </div>
          </div>
          <GisMap points={data.mapPoints} />
        </div>

        {/* Incident-Level Duplicate Clusters (Module 11) */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Incident-Level Clusters (Module 11)
          </h2>
          <p className="text-xs text-slate-500">
            Multiple citizen complaints grouped into shared real-world civic incidents.
          </p>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {data.incidents.map((inc) => (
              <div key={inc.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-indigo-700">{inc.department_code}</span>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                    {inc.complaint_count} Petitions • Sev {inc.severity_score}
                  </span>
                </div>
                <div className="mt-1 font-semibold text-slate-900">{inc.title}</div>
                <div className="text-slate-500 mt-0.5">
                  {inc.location_text} ({inc.ward})
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Department Performance Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900 mb-4">
          Department-Wise Grievance &amp; SLA Performance
        </h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase">
              <th className="py-2.5 pr-4">Department</th>
              <th className="py-2.5 px-4">Total</th>
              <th className="py-2.5 px-4">Resolved</th>
              <th className="py-2.5 px-4">High/Critical</th>
              <th className="py-2.5 px-4">Target SLA</th>
              <th className="py-2.5 pl-4">Avg Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.byDepartment.map((d) => (
              <tr key={d.code} className="hover:bg-slate-50">
                <td className="py-3 pr-4">
                  <div className="font-bold text-slate-900">{d.code}</div>
                  <div className="text-slate-500">{d.name}</div>
                </td>
                <td className="py-3 px-4 font-semibold">{d.total}</td>
                <td className="py-3 px-4 text-emerald-700 font-semibold">{d.resolved}</td>
                <td className="py-3 px-4 text-rose-700 font-semibold">{d.high_priority}</td>
                <td className="py-3 px-4 text-slate-600">{d.sla_hours}h</td>
                <td className="py-3 pl-4 font-semibold text-amber-600">
                  {d.avg_rating > 0 ? `${d.avg_rating}/5` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Distribution Breakdowns */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            By Status
          </h3>
          {data.byStatus.map((s) => (
            <div key={s.status} className="space-y-1 text-xs">
              <div className="flex justify-between font-medium">
                <span>{s.status}</span>
                <span>{s.count}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${Math.round((s.count / totalNum) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            By Urgency Level
          </h3>
          {data.byUrgency.map((u) => (
            <div key={u.urgency} className="space-y-1 text-xs">
              <div className="flex justify-between font-medium">
                <span>{u.urgency}</span>
                <span>{u.count}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-rose-500"
                  style={{ width: `${Math.round((u.count / totalNum) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Multilingual Distribution
          </h3>
          {data.byLanguage.map((l) => (
            <div key={l.language} className="space-y-1 text-xs">
              <div className="flex justify-between font-medium">
                <span>{l.language}</span>
                <span>{l.count}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.round((l.count / totalNum) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
