import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/auth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const isUuid = UUID_REGEX.test(id);

    const petitionRes = await query(
      `SELECT p.*, d.name as department_name, d.sla_hours, d.head_officer_name
       FROM petitions p
       LEFT JOIN departments d ON p.department_code = d.code
       WHERE ${isUuid ? 'p.id = $1' : 'UPPER(p.reference_id) = UPPER($1)'}
       LIMIT 1`,
      [id]
    );

    if (petitionRes.rows.length === 0) {
      return NextResponse.json({ error: 'Petition not found' }, { status: 404 });
    }

    const petition = petitionRes.rows[0];
    const timelineRes = await query(
      `SELECT * FROM petition_timeline WHERE petition_id = $1 ORDER BY created_at ASC`,
      [petition.id]
    );

    return NextResponse.json({
      petition,
      timeline: timelineRes.rows,
    });
  } catch (err) {
    console.error('GET /api/petitions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to load petition' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    const { id } = await context.params;
    const isUuid = UUID_REGEX.test(id);

    const existingRes = await query<{
      id: string;
      reference_id: string;
      citizen_id: string | null;
      department_code: string;
      urgency_level: string;
      status: string;
    }>(
      `SELECT id, reference_id, citizen_id, department_code, urgency_level, status
       FROM petitions
       WHERE ${isUuid ? 'id = $1' : 'UPPER(reference_id) = UPPER($1)'}
       LIMIT 1`,
      [id]
    );

    if (existingRes.rows.length === 0) {
      return NextResponse.json({ error: 'Petition not found' }, { status: 404 });
    }
    const existing = existingRes.rows[0];
    const body = await req.json();

    const actorName = session?.name || body.actorName || 'System User';
    const actorRole = session?.role || body.actorRole || 'officer';

    // 1. Citizen Resolution Confirmation / Reopen / Satisfaction Score (Modules 21 & 23)
    if (body.actionType === 'citizen_confirm') {
      const confirmed = Boolean(body.confirmed);
      const rating = body.rating ? Number(body.rating) : null;
      const feedback = body.feedback ? String(body.feedback).trim() : null;

      const newStatus = confirmed ? 'Confirmed Closed' : 'Reopened';
      await query(
        `UPDATE petitions
         SET status = $2,
             citizen_confirmed = $3,
             reopened_count = CASE WHEN $3 = FALSE THEN reopened_count + 1 ELSE reopened_count END,
             satisfaction_rating = COALESCE($4, satisfaction_rating),
             satisfaction_feedback = COALESCE($5, satisfaction_feedback),
             updated_at = NOW()
         WHERE id = $1`,
        [existing.id, newStatus, confirmed, rating, feedback]
      );

      await query(
        `INSERT INTO petition_timeline (petition_id, actor_id, actor_name, actor_role, action, notes)
         VALUES ($1, $2, $3, 'citizen', $4, $5)`,
        [
          existing.id,
          session?.id ?? null,
          actorName,
          confirmed ? 'Resolution Confirmed by Citizen' : 'Petition Reopened by Citizen',
          feedback || (confirmed ? `Satisfaction Rating: ${rating || 'N/A'}/5` : 'Issue reported as still unresolved'),
        ]
      );
    } else {
      // 2. Officer Review, AI Correction Feedback Loop (Module 09), and Status Update
      const newStatus = body.status || existing.status;
      const newDept = body.department_code || existing.department_code;
      const newUrgency = body.urgency_level || existing.urgency_level;
      const resolutionNotes = body.resolution_notes ?? null;
      const officerNotes = body.officer_notes || '';

      if (newDept !== existing.department_code || newUrgency !== existing.urgency_level) {
        await query(
          `INSERT INTO officer_feedback (petition_id, officer_id, predicted_dept, corrected_dept, predicted_urgency, corrected_urgency, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            existing.id,
            session?.id ?? null,
            existing.department_code,
            newDept,
            existing.urgency_level,
            newUrgency,
            officerNotes || 'Officer calibrated AI prediction',
          ]
        );
      }

      await query(
        `UPDATE petitions
         SET status = $2,
             department_code = $3,
             urgency_level = $4,
             resolution_notes = COALESCE($5, resolution_notes),
             assigned_officer_id = COALESCE($6, assigned_officer_id),
             resolved_at = CASE WHEN $2 = 'Resolved' THEN NOW() ELSE resolved_at END,
             updated_at = NOW()
         WHERE id = $1`,
        [existing.id, newStatus, newDept, newUrgency, resolutionNotes, session?.id ?? null]
      );

      await query(
        `INSERT INTO petition_timeline (petition_id, actor_id, actor_name, actor_role, action, notes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          existing.id,
          session?.id ?? null,
          actorName,
          actorRole,
          `Status updated to ${newStatus}`,
          officerNotes || resolutionNotes || `Department: ${newDept} • Urgency: ${newUrgency}`,
        ]
      );

      if (existing.citizen_id) {
        await query(
          `INSERT INTO notifications (user_id, petition_id, reference_id, title, message)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            existing.citizen_id,
            existing.id,
            existing.reference_id,
            `Petition ${existing.reference_id}: ${newStatus}`,
            resolutionNotes || officerNotes || `Your petition status is now ${newStatus} under ${newDept}.`,
          ]
        );
      }
    }

    const updatedRes = await query(
      `SELECT p.*, d.name as department_name
       FROM petitions p
       LEFT JOIN departments d ON p.department_code = d.code
       WHERE p.id = $1`,
      [existing.id]
    );
    const timelineRes = await query(
      `SELECT * FROM petition_timeline WHERE petition_id = $1 ORDER BY created_at ASC`,
      [existing.id]
    );

    return NextResponse.json({
      petition: updatedRes.rows[0],
      timeline: timelineRes.rows,
    });
  } catch (err) {
    console.error('PATCH /api/petitions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update petition' }, { status: 500 });
  }
}
