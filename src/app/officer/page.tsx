'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckSquare,
  Clock,
  Filter,
  History,
  Image as ImageIcon,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

interface PetitionRow {
  id: string;
  reference_id: string;
  citizen_name: string;
  title: string;
  original_text: string;
  translated_text: string;
  detected_language: string;
  input_mode: string;
  extracted_entities: {
    locations?: string[];
    services?: string[];
    pinCodes?: string[];
    durationMentioned?: string | null;
  };
  location_text: string;
  ward: string;
  predicted_category: string;
  department_code: string;
  department_name?: string;
  urgency_level: 'Low' | 'Medium' | 'High' | 'Critical';
  priority_score: number;
  is_flagged: boolean;
  similarity_score: number;
  image_screening: {
    hasImage?: boolean;
    fileName?: string;
    qualityScore?: number;
    relevanceScore?: number;
    isDuplicateImage?: boolean;
    manipulationRisk?: string;
    flags?: string[];
    verdict?: string;
  };
  ai_action_plan: string[];
  historical_recommendations: Array<{
    referenceId: string;
    title: string;
    resolutionNotes: string;
    resolvedHours: number;
  }>;
  estimated_resolution_hours: number;
  delay_risk: string;
  status: string;
  resolution_notes?: string | null;
  created_at: string;
}

interface Department {
  code: string;
  name: string;
}

export default function OfficerWorkbenchPage() {
  const [petitions, setPetitions] = useState<PetitionRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selected, setSelected] = useState<PetitionRow | null>(null);

  const [deptFilter, setDeptFilter] = useState('ALL');
  const [urgencyFilter, setUrgencyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Officer update form state
  const [editDept, setEditDept] = useState('');
  const [editUrgency, setEditUrgency] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [officerNotes, setOfficerNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const loadData = async () => {
    const params = new URLSearchParams();
    if (deptFilter !== 'ALL') params.set('department', deptFilter);
    if (urgencyFilter !== 'ALL') params.set('urgency', urgencyFilter);
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());

    const res = await fetch(`/api/petitions?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      const rows: PetitionRow[] = data.petitions || [];
      setPetitions(rows);
      setDepartments(data.departments || []);
      if (rows.length > 0 && (!selected || !rows.some((r) => r.id === selected.id))) {
        selectPetition(rows[0]);
      } else if (selected) {
        const refreshed = rows.find((r) => r.id === selected.id);
        if (refreshed) selectPetition(refreshed);
      }
    }
  };

  const selectPetition = (p: PetitionRow) => {
    setSelected(p);
    setEditDept(p.department_code);
    setEditUrgency(p.urgency_level);
    setEditStatus(p.status);
    setResolutionNotes(p.resolution_notes || '');
    setOfficerNotes('');
    setSaveMsg('');
  };

  useEffect(() => {
    loadData();
  }, [deptFilter, urgencyFilter, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleOfficerUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setSaveMsg('');
    try {
      const res = await fetch(`/api/petitions/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department_code: editDept,
          urgency_level: editUrgency,
          status: editStatus,
          resolution_notes: resolutionNotes || undefined,
          officer_notes: officerNotes || undefined,
        }),
      });
      if (res.ok) {
        setSaveMsg('Updated petition & logged AI calibration feedback.');
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const urgencyColors: Record<string, string> = {
    Critical: 'bg-rose-100 text-rose-800 border-rose-200',
    High: 'bg-orange-100 text-orange-800 border-orange-200',
    Medium: 'bg-blue-100 text-blue-800 border-blue-200',
    Low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Government Officer Triage Workbench
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Verify AI routing, inspect image evidence, execute action plans, and calibrate predictions.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ref ID, ward..."
              className="rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Find
          </button>
        </form>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm text-xs">
        <span className="flex items-center gap-1 font-semibold text-slate-500">
          <Filter className="h-3.5 w-3.5" /> Filters:
        </span>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium"
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>

        <select
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium"
        >
          <option value="ALL">All Urgencies</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium"
        >
          <option value="ALL">All Statuses</option>
          {['Routed', 'AI Triaged', 'Under Review', 'In Progress', 'Resolved', 'Confirmed Closed', 'Reopened'].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>
      </div>

      {/* Main Split View */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Queue */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
          {petitions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No petitions match the selected filters.
            </div>
          ) : (
            petitions.map((p) => {
              const isSelected = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => selectPetition(p)}
                  className={`w-full text-left rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {p.reference_id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {p.is_flagged && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <AlertOctagon className="h-2.5 w-2.5" /> FLAGGED
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          urgencyColors[p.urgency_level] || ''
                        }`}
                      >
                        {p.urgency_level} ({p.priority_score})
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-slate-900 line-clamp-1">
                    {p.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>{p.department_code}</span>
                    <span>•</span>
                    <span>{p.ward}</span>
                    <span>•</span>
                    <span className="font-semibold text-slate-700">{p.status}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Inspector */}
        <div className="lg:col-span-7">
          {!selected ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Select a petition from the triage queue to inspect AI analysis.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
              {/* Header */}
              <div className="border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    {selected.reference_id} • {selected.input_mode.toUpperCase()} • {selected.detected_language}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    <Clock className="h-3.5 w-3.5" />
                    Est. {selected.estimated_resolution_hours}h • Delay Risk: {selected.delay_risk}
                  </span>
                </div>
                <h2 className="mt-2 text-lg sm:text-xl font-bold text-slate-900">
                  {selected.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {selected.location_text} ({selected.ward}) —
                  Submitted by {selected.citizen_name}
                </p>
              </div>

              {/* Description & Translation */}
              <div className="space-y-2 text-xs">
                <div className="font-bold uppercase tracking-wider text-slate-500">
                  Petition Content
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{selected.original_text}</p>
                {selected.translated_text && selected.translated_text !== selected.original_text && (
                  <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3 text-slate-800">
                    <strong>IndicTrans2 Translation:</strong> {selected.translated_text}
                  </div>
                )}
              </div>

              {/* Image Evidence Screening (Module 20) */}
              {selected.image_screening?.hasImage && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold text-slate-800">
                      <ImageIcon className="h-4 w-4 text-indigo-600" />
                      Image Evidence Screening (Module 20)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        selected.image_screening.verdict === 'Verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selected.image_screening.verdict}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    File: {selected.image_screening.fileName} • Quality:{' '}
                    {selected.image_screening.qualityScore}% • Manipulation Risk:{' '}
                    {selected.image_screening.manipulationRisk}
                  </div>
                  {selected.image_screening.flags && selected.image_screening.flags.length > 0 && (
                    <div className="text-rose-700 font-medium">
                      Flags: {selected.image_screening.flags.join('; ')}
                    </div>
                  )}
                </div>
              )}

              {/* AI Action Plan (Module 22) */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-800">
                  <Sparkles className="h-4 w-4" />
                  AI-Generated Action Plan (Module 22)
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {(selected.ai_action_plan || []).map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckSquare className="h-3.5 w-3.5 mt-0.5 text-indigo-600 shrink-0" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Historical Recommendations (Module 13) */}
              {selected.historical_recommendations && selected.historical_recommendations.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <History className="h-4 w-4" />
                    Historical Resolution Precedents (Module 13)
                  </div>
                  {selected.historical_recommendations.slice(0, 2).map((h) => (
                    <div key={h.referenceId} className="rounded-lg bg-white p-2.5 border border-slate-200 text-xs">
                      <div className="font-semibold text-slate-900">
                        {h.referenceId}: {h.title}
                      </div>
                      <div className="text-slate-600 mt-0.5">{h.resolutionNotes}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Officer Review, Calibration & Status Update (Module 09) */}
              <form onSubmit={handleOfficerUpdate} className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Officer Verification, AI Feedback &amp; Status Update (Module 09)
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Department</label>
                    <select
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                    >
                      {departments.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Urgency</label>
                    <select
                      value={editUrgency}
                      onChange={(e) => setEditUrgency(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                    >
                      {['Critical', 'High', 'Medium', 'Low'].map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                    >
                      {['AI Triaged', 'Routed', 'Under Review', 'In Progress', 'Resolved'].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Resolution Notes (Shown to Citizen)
                    </label>
                    <textarea
                      rows={2}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Describe field work completed..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Officer Calibration / Audit Note
                    </label>
                    <textarea
                      rows={2}
                      value={officerNotes}
                      onChange={(e) => setOfficerNotes(e.target.value)}
                      placeholder="Reason for dept/urgency override or inspection note..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                </div>

                {saveMsg && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> {saveMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? 'Saving Update...' : 'Save Officer Review & Notify Citizen'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
