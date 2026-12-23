'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Mic,
  MicOff,
  Upload,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Star,
  RotateCcw,
  Send,
  ExternalLink,
} from 'lucide-react';

interface ClarificationQuestion {
  id: string;
  field: string;
  question: string;
  placeholder: string;
}

interface PreAnalysis {
  detectedLanguage: string;
  translatedText: string;
  predictedCategory: string;
  departmentCode: string;
  departmentName: string;
  departmentConfidence: number;
  urgencyLevel: string;
  priorityScore: number;
  resolvedLocation: string;
  ward: string;
  duplicateOfRef: string | null;
  clarificationQuestions: ClarificationQuestion[];
  estimatedResolutionHours: number;
}

interface PetitionItem {
  id: string;
  reference_id: string;
  title: string;
  original_text: string;
  detected_language: string;
  input_mode: string;
  department_code: string;
  department_name?: string;
  urgency_level: string;
  priority_score: number;
  status: string;
  ward: string;
  location_text: string;
  resolution_notes?: string | null;
  satisfaction_rating?: number | null;
  qr_code_data_url?: string | null;
  created_at: string;
}

export default function CitizenPortalPage() {
  const [inputMode, setInputMode] = useState<'text' | 'voice' | 'pdf' | 'word' | 'image'>('text');
  const [citizenName, setCitizenName] = useState('Ananya Sharma');
  const [citizenPhone, setCitizenPhone] = useState('+91 98401 22345');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [location, setLocation] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<PreAnalysis | null>(null);
  const [clarificationAnswers, setClarificationAnswers] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<PetitionItem | null>(null);
  const [error, setError] = useState('');

  const [petitions, setPetitions] = useState<PetitionItem[]>([]);
  const [ratingMap, setRatingMap] = useState<Record<string, number>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

  const loadPetitions = async () => {
    const res = await fetch('/api/petitions');
    if (res.ok) {
      const data = await res.json();
      setPetitions(data.petitions || []);
    }
  };

  useEffect(() => {
    loadPetitions();
  }, []);

  const handleVoiceDictation = () => {
    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Live browser speech recognition is unavailable here. You can type or upload an audio file.');
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition = new (SpeechRecognition as any)();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setIsRecording(true);
    setError('');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setIsRecording(false);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
    recognition.start();
  };

  const runAiPreCheck = async () => {
    if (!text.trim() && !title.trim()) {
      setError('Please enter a title or grievance description first.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const res = await fetch('/api/petitions/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, text, location, inputMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setAnalysis(data.analysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI pre-check failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !title.trim() && !selectedFile) {
      setError('Please provide a description or upload a file.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('citizenName', citizenName);
      formData.append('citizenPhone', citizenPhone);
      formData.append('title', title);
      formData.append('text', text);
      formData.append('location', location);
      formData.append('inputMode', inputMode);

      const qaPayload = (analysis?.clarificationQuestions || []).map((q) => ({
        question: q.question,
        answer: clarificationAnswers[q.id] || '',
      }));
      formData.append('clarificationQa', JSON.stringify(qaPayload));

      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const res = await fetch('/api/petitions', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');

      setReceipt(data.petition);
      setTitle('');
      setText('');
      setLocation('');
      setSelectedFile(null);
      setAnalysis(null);
      setClarificationAnswers({});
      await loadPetitions();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit petition');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCitizenConfirm = async (petitionId: string, confirmed: boolean) => {
    const rating = ratingMap[petitionId] || (confirmed ? 5 : 2);
    const feedback = feedbackMap[petitionId] || '';
    const res = await fetch(`/api/petitions/${petitionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actionType: 'citizen_confirm',
        confirmed,
        rating: confirmed ? rating : undefined,
        feedback,
      }),
    });
    if (res.ok) {
      await loadPetitions();
    }
  };

  const loadSampleIndic = () => {
    setInputMode('text');
    setTitle('अन्ना नगर में पानी की पाइपलाइन लीकेज');
    setText('अन्ना नगर 2nd एवेन्यू में पिछले 3 दिनों से पानी की पाइपलाइन टूटी है और गंदा पानी आ रहा है।');
    setLocation('2nd Avenue, Anna Nagar');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Citizen Grievance Submission &amp; Tracking
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Multimodal submission (Text, Voice, PDF, Word, Image) with AI Clarification &amp; QR Receipt.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSampleIndic}
          className="self-start rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
        >
          Try Multilingual Hindi Sample
        </button>
      </div>

      {/* Receipt Banner after successful submit */}
      {receipt && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                <CheckCircle2 className="h-5 w-5" />
                Petition Submitted &amp; AI Triaged!
              </div>
              <div className="text-sm text-emerald-900">
                Reference ID:{' '}
                <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-200">
                  {receipt.reference_id}
                </span>
              </div>
              <div className="text-xs text-emerald-800">
                Routed to <strong>{receipt.department_code}</strong> • Priority:{' '}
                <strong>{receipt.urgency_level} ({receipt.priority_score}/100)</strong> • Language:{' '}
                <strong>{receipt.detected_language}</strong>
              </div>
              <Link
                href={`/track/${receipt.reference_id}`}
                className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-900 underline"
              >
                Open Live Tracking Page <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
            {receipt.qr_code_data_url && (
              <div className="flex flex-col items-center rounded-xl bg-white p-3 border border-emerald-200">
                <img
                  src={receipt.qr_code_data_url}
                  alt={`QR Code for ${receipt.reference_id}`}
                  className="h-24 w-24"
                />
                <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                  <QrCode className="h-3 w-3" /> Scan to Track
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Multimodal Submission Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5"
        >
          {/* Input Mode Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              1. Select Submission Format (Module 15)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { id: 'text', label: 'Text', icon: FileText },
                { id: 'voice', label: 'Voice', icon: Mic },
                { id: 'pdf', label: 'PDF', icon: Upload },
                { id: 'word', label: 'Word', icon: FileText },
                { id: 'image', label: 'Image', icon: ImageIcon },
              ].map((m) => {
                const Icon = m.icon;
                const active = inputMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInputMode(m.id as typeof inputMode)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Citizen Name
              </label>
              <input
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number (SMS/Alerts)
              </label>
              <input
                type="text"
                value={citizenPhone}
                onChange={(e) => setCitizenPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Petition Subject / Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Broken water pipeline near Adyar school"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Grievance Description (Any Indian Language or English)
              </label>
              {inputMode === 'voice' && (
                <button
                  type="button"
                  onClick={handleVoiceDictation}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    isRecording
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
                  }`}
                >
                  {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {isRecording ? 'Stop Mic' : 'Start Voice Dictation'}
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Describe the issue, affected area, how long it has been happening, and any safety risks..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Location / Street / Ward / Landmark
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., 4th Main Road, Adyar, Chennai 600020"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* File Upload for Voice Audio / PDF / Word / Image */}
          {(inputMode === 'pdf' || inputMode === 'word' || inputMode === 'image' || inputMode === 'voice') && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Upload {inputMode.toUpperCase()} File
              </label>
              <input
                type="file"
                accept={
                  inputMode === 'pdf'
                    ? '.pdf'
                    : inputMode === 'word'
                      ? '.doc,.docx'
                      : inputMode === 'image'
                        ? 'image/*'
                        : 'audio/*'
                }
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
              />
              {selectedFile && (
                <p className="mt-1.5 text-xs text-emerald-700 font-medium">
                  Attached: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                </p>
              )}
            </div>
          )}

          {/* Interactive AI Clarification Questions (Module 16) */}
          {analysis && analysis.clarificationQuestions.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                AI Petition Clarification (Module 16)
              </div>
              {analysis.clarificationQuestions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    {q.question}
                  </label>
                  <input
                    type="text"
                    value={clarificationAnswers[q.id] || ''}
                    onChange={(e) =>
                      setClarificationAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder={q.placeholder}
                    className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={runAiPreCheck}
              disabled={analyzing}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {analyzing ? 'Analyzing...' : 'Run AI Pre-Check'}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting & Routing...' : 'Submit Petition'}
            </button>
          </div>
        </form>

        {/* Right: Live AI Pre-Analysis Preview */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Live AI Triage Preview
            </h2>
            {!analysis ? (
              <div className="mt-4 rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500">
                Enter your complaint details and click <strong>Run AI Pre-Check</strong> to preview
                language detection, department routing, priority score, duplicate check, and
                clarification prompts.
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Detected Language</span>
                  <span className="font-semibold text-slate-900">{analysis.detectedLanguage}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Predicted Department</span>
                  <span className="font-semibold text-indigo-700">
                    {analysis.departmentCode} ({Math.round(analysis.departmentConfidence * 100)}%)
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Urgency &amp; Impact Score</span>
                  <span className="font-bold text-rose-600">
                    {analysis.urgencyLevel} ({analysis.priorityScore}/100)
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Extracted Ward</span>
                  <span className="font-semibold text-slate-900">{analysis.ward}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Est. Resolution SLA</span>
                  <span className="font-semibold text-slate-900">
                    ~{analysis.estimatedResolutionHours} hours
                  </span>
                </div>
                {analysis.duplicateOfRef && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-amber-800">
                    Possible related grievance detected: <strong>{analysis.duplicateOfRef}</strong>
                  </div>
                )}
                {analysis.detectedLanguage !== 'English' && (
                  <div className="rounded-lg bg-slate-50 p-2.5 text-slate-700">
                    <div className="font-semibold text-slate-500 mb-1">IndicTrans2 Translation</div>
                    {analysis.translatedText}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Citizen Petitions List + Resolution Confirmation & Satisfaction Score */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
              Recent Petitions &amp; Resolution Confirmation
            </h2>
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {petitions.slice(0, 8).map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/track/${p.reference_id}`}
                      className="font-mono font-bold text-indigo-600 hover:underline"
                    >
                      {p.reference_id}
                    </Link>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {p.status}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 line-clamp-1">{p.title}</div>
                  <div className="text-slate-500">
                    {p.department_code} • {p.ward} • {p.urgency_level}
                  </div>

                  {p.status === 'Resolved' && (
                    <div className="mt-2 rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 space-y-2">
                      <div className="font-semibold text-emerald-900">
                        Officer marked Resolved — Confirm &amp; Rate (Modules 21 &amp; 23)
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              setRatingMap((prev) => ({ ...prev, [p.id]: star }))
                            }
                            className={`p-0.5 ${
                              (ratingMap[p.id] || 5) >= star ? 'text-amber-500' : 'text-slate-300'
                            }`}
                          >
                            <Star className="h-4 w-4 fill-current" />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Optional feedback..."
                        value={feedbackMap[p.id] || ''}
                        onChange={(e) =>
                          setFeedbackMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className="w-full rounded border border-emerald-300 bg-white px-2 py-1 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleCitizenConfirm(p.id, true)}
                          className="flex-1 rounded bg-emerald-600 py-1.5 font-semibold text-white hover:bg-emerald-700"
                        >
                          Confirm Resolved
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCitizenConfirm(p.id, false)}
                          className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <RotateCcw className="h-3 w-3" /> Reopen
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
