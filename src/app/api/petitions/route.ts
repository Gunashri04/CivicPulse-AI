import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import mammoth from 'mammoth';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/auth';
import { runFullTriageAnalysis, screenImageEvidence } from '@/lib/ai-engine';

function extractReadableTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const matches = raw.match(/\(([^()]{3,200})\)/g) || [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).replace(/\\[nrt]/g, ' '))
    .filter((s) => /[a-zA-Z0-9]{2,}/.test(s))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 4000);
}

export async function GET(req: NextRequest) {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    const { searchParams } = new URL(req.url);

    const status = searchParams.get('status');
    const department = searchParams.get('department');
    const urgency = searchParams.get('urgency');
    const search = searchParams.get('search');
    const flagged = searchParams.get('flagged');
    const mine = searchParams.get('mine');

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }
    if (department && department !== 'ALL') {
      params.push(department);
      conditions.push(`p.department_code = $${params.length}`);
    }
    if (urgency && urgency !== 'ALL') {
      params.push(urgency);
      conditions.push(`p.urgency_level = $${params.length}`);
    }
    if (flagged === 'true') {
      conditions.push(`p.is_flagged = TRUE`);
    }
    if (mine === 'true' && session) {
      params.push(session.id);
      conditions.push(`p.citizen_id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(p.reference_id ILIKE $${idx} OR p.title ILIKE $${idx} OR p.original_text ILIKE $${idx} OR p.location_text ILIKE $${idx} OR p.ward ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const petitionsRes = await query(
      `SELECT p.*, d.name as department_name
       FROM petitions p
       LEFT JOIN departments d ON p.department_code = d.code
       ${whereClause}
       ORDER BY p.priority_score DESC, p.created_at DESC
       LIMIT 100`,
      params
    );

    const departmentsRes = await query('SELECT * FROM departments ORDER BY name ASC');
    const incidentsRes = await query(
      'SELECT * FROM incidents ORDER BY severity_score DESC, complaint_count DESC LIMIT 20'
    );

    return NextResponse.json({
      petitions: petitionsRes.rows,
      departments: departmentsRes.rows,
      incidents: incidentsRes.rows,
    });
  } catch (err) {
    console.error('GET /api/petitions error:', err);
    return NextResponse.json({ error: 'Failed to fetch petitions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    const contentType = req.headers.get('content-type') || '';

    let title = '';
    let text = '';
    let location = '';
    let citizenName = session?.name || 'Guest Citizen';
    let citizenPhone = '';
    let inputMode: 'text' | 'voice' | 'pdf' | 'word' | 'image' = 'text';
    let clarificationQa: Array<{ question: string; answer: string }> = [];
    let attachmentMeta: Record<string, unknown> = {};
    let imageFileInfo: { name: string; size: number; type: string; existingDuplicate?: boolean } | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      title = String(formData.get('title') || '').trim();
      text = String(formData.get('text') || '').trim();
      location = String(formData.get('location') || '').trim();
      citizenName = String(formData.get('citizenName') || session?.name || 'Citizen User').trim();
      citizenPhone = String(formData.get('citizenPhone') || '').trim();
      const modeRaw = String(formData.get('inputMode') || 'text');
      if (['text', 'voice', 'pdf', 'word', 'image'].includes(modeRaw)) {
        inputMode = modeRaw as typeof inputMode;
      }

      const qaRaw = formData.get('clarificationQa');
      if (qaRaw) {
        try {
          clarificationQa = JSON.parse(String(qaRaw));
        } catch {
          clarificationQa = [];
        }
      }

      const uploadedFile = formData.get('file') as File | null;
      if (uploadedFile && uploadedFile.size > 0) {
        const buffer = Buffer.from(await uploadedFile.arrayBuffer());
        attachmentMeta = {
          fileName: uploadedFile.name,
          fileSizeBytes: uploadedFile.size,
          mimeType: uploadedFile.type,
        };

        if (
          uploadedFile.name.toLowerCase().endsWith('.docx') ||
          uploadedFile.type.includes('wordprocessingml')
        ) {
          inputMode = 'word';
          try {
            const result = await mammoth.extractRawText({ buffer });
            const extracted = result.value.replace(/\s+/g, ' ').trim();
            if (extracted) {
              text = text ? `${text}\n\n[Extracted from Word]: ${extracted}` : extracted;
            }
          } catch (e) {
            console.warn('DOCX parse fallback:', e);
          }
        } else if (
          uploadedFile.name.toLowerCase().endsWith('.pdf') ||
          uploadedFile.type === 'application/pdf'
        ) {
          inputMode = 'pdf';
          const extracted = extractReadableTextFromPdfBuffer(buffer);
          if (extracted) {
            text = text ? `${text}\n\n[Extracted from PDF]: ${extracted}` : extracted;
          } else if (!text) {
            text = `Uploaded PDF petition document: ${uploadedFile.name}`;
          }
        } else if (uploadedFile.type.startsWith('image/')) {
          inputMode = 'image';
          const dupCheck = await query(
            `SELECT id FROM petitions WHERE image_screening->>'fileName' = $1 LIMIT 1`,
            [uploadedFile.name]
          );
          imageFileInfo = {
            name: uploadedFile.name,
            size: uploadedFile.size,
            type: uploadedFile.type,
            existingDuplicate: dupCheck.rows.length > 0,
          };
        } else if (uploadedFile.type.startsWith('audio/')) {
          inputMode = 'voice';
          if (!text) {
            text = `Voice grievance recording submitted (${uploadedFile.name}, ${Math.round(uploadedFile.size / 1024)} KB).`;
          }
        }
      }
    } else {
      const body = await req.json();
      title = String(body.title || '').trim();
      text = String(body.text || '').trim();
      location = String(body.location || '').trim();
      citizenName = String(body.citizenName || session?.name || 'Citizen User').trim();
      citizenPhone = String(body.citizenPhone || '').trim();
      inputMode = (body.inputMode || 'text') as typeof inputMode;
      clarificationQa = Array.isArray(body.clarificationQa) ? body.clarificationQa : [];
    }

    if (!text && !title) {
      return NextResponse.json(
        { error: 'Petition description or document content is required' },
        { status: 400 }
      );
    }

    // Merge interactive clarification answers into text
    const qaSuffix = clarificationQa
      .filter((item) => item.answer && item.answer.trim())
      .map((item) => `${item.question} -> ${item.answer.trim()}`)
      .join(' | ');

    const fullText = qaSuffix ? `${text} [Clarifications: ${qaSuffix}]` : text;
    const finalTitle = title || fullText.slice(0, 85);

    const analysis = await runFullTriageAnalysis({
      title: finalTitle,
      text: fullText,
      location,
      inputMode,
    });

    const imageScreening = screenImageEvidence(imageFileInfo);

    // Generate unique Petition Reference ID
    const countRes = await query<{ count: string }>('SELECT COUNT(*)::text as count FROM petitions');
    const seq = 1001 + parseInt(countRes.rows[0]?.count || '0', 10);
    const randomSuffix = Math.floor(10 + Math.random() * 89);
    const referenceId = `PET-2026-${seq}${randomSuffix}`;

    // Link or create Incident cluster (Module 11)
    let incidentId = analysis.incidentId;
    if (incidentId) {
      await query(
        `UPDATE incidents
         SET complaint_count = complaint_count + 1,
             severity_score = LEAST(100, GREATEST(severity_score, $2)),
             updated_at = NOW()
         WHERE id = $1`,
        [incidentId, analysis.priorityScore]
      );
    } else if (analysis.priorityScore >= 65) {
      const incRes = await query<{ id: string }>(
        `INSERT INTO incidents (title, department_code, location_text, ward, latitude, longitude, complaint_count, severity_score, status)
         VALUES ($1, $2, $3, $4, $5, $6, 1, $7, 'Active')
         RETURNING id`,
        [
          `${analysis.ward}: ${analysis.predictedCategory}`,
          analysis.departmentCode,
          analysis.resolvedLocation,
          analysis.ward,
          analysis.latitude,
          analysis.longitude,
          analysis.priorityScore,
        ]
      );
      incidentId = incRes.rows[0].id;
    }

    // Generate QR Code (Module 24)
    const origin = req.headers.get('origin') || 'http://localhost:3000';
    const qrCodeDataUrl = await QRCode.toDataURL(`${origin}/track/${referenceId}`, {
      width: 240,
      margin: 1,
    });

    const inserted = await query<{ id: string }>(
      `INSERT INTO petitions (
        reference_id, citizen_id, citizen_name, citizen_phone, title, original_text,
        translated_text, detected_language, input_mode, attachment_meta, extracted_entities,
        location_text, ward, latitude, longitude, predicted_category, department_code,
        urgency_level, priority_score, is_flagged, impact_factors, duplicate_of_id,
        incident_id, similarity_score, image_screening, ai_action_plan,
        historical_recommendations, estimated_resolution_hours, delay_risk, status,
        clarification_qa, qr_code_data_url
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10::jsonb, $11::jsonb,
        $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21::jsonb, $22,
        $23, $24, $25::jsonb, $26::jsonb,
        $27::jsonb, $28, $29, 'Routed',
        $30::jsonb, $31
      ) RETURNING id`,
      [
        referenceId,
        session?.id ?? null,
        citizenName,
        citizenPhone || null,
        finalTitle,
        fullText,
        analysis.translatedText,
        analysis.detectedLanguage,
        inputMode,
        JSON.stringify(attachmentMeta),
        JSON.stringify(analysis.extractedEntities),
        analysis.resolvedLocation,
        analysis.ward,
        analysis.latitude,
        analysis.longitude,
        analysis.predictedCategory,
        analysis.departmentCode,
        analysis.urgencyLevel,
        analysis.priorityScore,
        analysis.isFlagged,
        JSON.stringify(analysis.impactFactors),
        analysis.duplicateOfId,
        incidentId,
        analysis.similarityScore,
        JSON.stringify(imageScreening),
        JSON.stringify(analysis.aiActionPlan),
        JSON.stringify(analysis.historicalRecommendations),
        analysis.estimatedResolutionHours,
        analysis.delayRisk,
        JSON.stringify(clarificationQa),
        qrCodeDataUrl,
      ]
    );

    const petitionId = inserted.rows[0].id;

    // Timeline entries
    await query(
      `INSERT INTO petition_timeline (petition_id, actor_id, actor_name, actor_role, action, notes)
       VALUES ($1, $2, $3, 'citizen', 'Petition Submitted', $4)`,
      [petitionId, session?.id ?? null, citizenName, `Submitted via ${inputMode.toUpperCase()} (${analysis.detectedLanguage})`]
    );
    await query(
      `INSERT INTO petition_timeline (petition_id, actor_name, actor_role, action, notes)
       VALUES ($1, 'CivicPulse AI Triage Engine', 'system', 'AI Triaged & Auto-Routed', $2)`,
      [
        petitionId,
        `Routed to ${analysis.departmentName} • Urgency: ${analysis.urgencyLevel} (${analysis.priorityScore}/100)${analysis.duplicateOfRef ? ` • Linked to ${analysis.duplicateOfRef}` : ''}`,
      ]
    );

    if (session?.id) {
      await query(
        `INSERT INTO notifications (user_id, petition_id, reference_id, title, message)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          session.id,
          petitionId,
          referenceId,
          `Petition ${referenceId} Routed to ${analysis.departmentCode}`,
          `AI Triage assigned ${analysis.urgencyLevel} priority. Estimated resolution: ${analysis.estimatedResolutionHours}h.`,
        ]
      );
    }

    const createdRes = await query(
      `SELECT p.*, d.name as department_name
       FROM petitions p
       LEFT JOIN departments d ON p.department_code = d.code
       WHERE p.id = $1`,
      [petitionId]
    );

    return NextResponse.json(
      { petition: createdRes.rows[0], analysis, imageScreening },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/petitions error:', err);
    return NextResponse.json({ error: 'Failed to submit petition' }, { status: 500 });
  }
}
