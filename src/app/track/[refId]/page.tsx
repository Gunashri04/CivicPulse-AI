'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  MapPin,
  ShieldCheck,
  QrCode,
  CheckCircle2,
  RotateCcw,
  Star,
} from 'lucide-react';

interface TimelineEntry {
  id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  notes: string;
  created_at: string;
}

interface PetitionDetail {
  id: string;
  reference_id: string;
  citizen_name: string;
  title: string;
  original_text: string;
  translated_text: string;
  detected_language: string;
  input_mode: string;
  location_text: string;
  ward: string;
  predicted_category: string;
  department_code: string;
  department_name?: string;
  urgency_level: string;
  priority_score: number;
  delay_risk: string;
  estimated_resolution_hours: number;
  status: string;
  resolution_notes?: string | null;
  satisfaction_rating?: number | null;
  qr_code_data_url?: string | null;
  created_at: string;
}

function TrackDetailContent() {
  const params = useParams<{ refId: string }>();
  const refId = params.refId;

  const [petition, setPetition] = useState<PetitionDetail | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');

  const loadDetail = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/petitions/${encodeURIComponent(refId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Petition not found');
      setPetition(data.petition);
      setTimeline(data.timeline || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load petition');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (refId) loadDetail();
  }, [refId]);

  const handleCitizenAction = async (confirmed: boolean) => {
    if (!petition) return;
    const res = await fetch(`/api/petitions/${petition.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actionType: 'citizen_confirm',
        confirmed,
        rating: confirmed ? rating : undefined,
        feedback,
      }),
    });
    if (res.ok) await loadDetail();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">
        Loading petition tracking details...
      </div>
    );
  }

  if (error || !petition) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700 text-sm font-medium">
          {error || 'Petition not found'}
        </div>
        <Link href="/track" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Search
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/track"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Track Another Petition
      </Link>

      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
              {petition.reference_id}
            </span>
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
              {petition.status}
            </span>
            <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
              {petition.urgency_level} ({petition.priority_score}/100)
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{petition.title}</h1>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {petition.location_text} ({petition.ward})
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
              {petition.department_name || petition.department_code}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Est. SLA: {petition.estimated_resolution_hours}h (Delay Risk: {petition.delay_risk})
            </span>
          </div>
        </div>

        {petition.qr_code_data_url && (
          <div className="flex flex-col items-center self-start rounded-xl border border-slate-200 bg-slate-50 p-3">
            <img src={petition.qr_code_data_url} alt="Petition QR" className="h-24 w-24" />
            <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-slate-500">
              <QrCode className="h-3 w-3" /> Module 24 QR
            </span>
          </div>
        )}
      </div>

      {/* Description & Resolution Confirmation */}
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Submitted Grievance ({petition.detected_language} • {petition.input_mode.toUpperCase()})
            </h2>
            <p className="text-sm text-slate-800 leading-relaxed">{petition.original_text}</p>
            {petition.translated_text && petition.translated_text !== petition.original_text && (
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 border border-slate-100">
                <strong className="block text-slate-500 mb-1">English Translation:</strong>
                {petition.translated_text}
              </div>
            )}
            {petition.resolution_notes && (
              <div className="rounded-xl bg-emerald-50 p-3.5 text-xs text-emerald-900 border border-emerald-200">
                <strong className="block font-bold mb-1">Department Resolution Notes:</strong>
                {petition.resolution_notes}
              </div>
            )}
          </div>

          {petition.status === 'Resolved' && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5" />
                Confirm Resolution &amp; Rate Experience
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className={rating >= s ? 'text-amber-500' : 'text-slate-300'}
                  >
                    <Star className="h-5 w-5 fill-current" />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share your feedback on resolution quality..."
                className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => handleCitizenAction(true)}
                  className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Confirm Issue Resolved
                </button>
                <button
                  onClick={() => handleCitizenAction(false)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reopen
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Real-Time Audit Timeline
          </h2>
          <div className="space-y-4">
            {timeline.map((t) => (
              <div key={t.id} className="relative pl-5 border-l-2 border-indigo-200">
                <div className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-indigo-600" />
                <div className="text-xs font-bold text-slate-900">{t.action}</div>
                <div className="text-[11px] text-slate-500">
                  {t.actor_name} ({t.actor_role})
                </div>
                {t.notes && <p className="mt-1 text-xs text-slate-700">{t.notes}</p>}
                <div className="mt-0.5 text-[10px] text-slate-400">
                  {new Date(t.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TrackDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">
          Loading petition tracking details...
        </div>
      }
    >
      <TrackDetailContent />
    </Suspense>
  );
}
