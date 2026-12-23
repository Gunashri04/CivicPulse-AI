import { NextRequest, NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/seed';
import { runFullTriageAnalysis } from '@/lib/ai-engine';

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const title = String(body.title || '').trim();
    const text = String(body.text || '').trim();
    const location = String(body.location || '').trim();
    const inputMode = String(body.inputMode || 'text');

    if (!text && !title) {
      return NextResponse.json(
        { error: 'Please provide a petition title or description for AI analysis' },
        { status: 400 }
      );
    }

    const analysis = await runFullTriageAnalysis({
      title: title || text.slice(0, 80),
      text: text || title,
      location,
      inputMode,
    });

    return NextResponse.json({ analysis });
  } catch (err) {
    console.error('AI analysis error:', err);
    return NextResponse.json({ error: 'Failed to analyze petition' }, { status: 500 });
  }
}
