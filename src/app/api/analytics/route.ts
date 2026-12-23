import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureSeeded();

    const summaryRes = await query<{
      total: string;
      critical_count: string;
      resolved_count: string;
      high_delay_risk: string;
      avg_priority: string;
      avg_satisfaction: string;
      avg_est_hours: string;
    }>(`
      SELECT
        COUNT(*)::text as total,
        COUNT(*) FILTER (WHERE urgency_level = 'Critical')::text as critical_count,
        COUNT(*) FILTER (WHERE status IN ('Resolved', 'Confirmed Closed'))::text as resolved_count,
        COUNT(*) FILTER (WHERE delay_risk = 'High' AND status NOT IN ('Resolved', 'Confirmed Closed'))::text as high_delay_risk,
        COALESCE(ROUND(AVG(priority_score)::numeric, 1), 0)::text as avg_priority,
        COALESCE(ROUND(AVG(satisfaction_rating)::numeric, 2), 0)::text as avg_satisfaction,
        COALESCE(ROUND(AVG(estimated_resolution_hours)::numeric, 1), 0)::text as avg_est_hours
      FROM petitions
    `);

    const byDeptRes = await query(`
      SELECT d.code, d.name, d.sla_hours,
        COUNT(p.id)::int as total,
        COUNT(p.id) FILTER (WHERE p.status IN ('Resolved', 'Confirmed Closed'))::int as resolved,
        COUNT(p.id) FILTER (WHERE p.urgency_level IN ('Critical', 'High'))::int as high_priority,
        COALESCE(ROUND(AVG(p.satisfaction_rating)::numeric, 2), 0)::float as avg_rating
      FROM departments d
      LEFT JOIN petitions p ON d.code = p.department_code
      GROUP BY d.code, d.name, d.sla_hours
      ORDER BY total DESC
    `);

    const byStatusRes = await query(`
      SELECT status, COUNT(*)::int as count
      FROM petitions
      GROUP BY status
      ORDER BY count DESC
    `);

    const byUrgencyRes = await query(`
      SELECT urgency_level as urgency, COUNT(*)::int as count
      FROM petitions
      GROUP BY urgency_level
    `);

    const byLanguageRes = await query(`
      SELECT detected_language as language, COUNT(*)::int as count
      FROM petitions
      GROUP BY detected_language
      ORDER BY count DESC
    `);

    const mapPointsRes = await query(`
      SELECT id, reference_id, title, department_code, urgency_level, priority_score,
             status, ward, location_text, latitude, longitude, detected_language
      FROM petitions
      ORDER BY priority_score DESC
      LIMIT 100
    `);

    const incidentsRes = await query(`
      SELECT * FROM incidents ORDER BY severity_score DESC, complaint_count DESC LIMIT 15
    `);

    const feedbackRes = await query(`
      SELECT COUNT(*)::int as total_calibrations FROM officer_feedback
    `);

    return NextResponse.json({
      summary: summaryRes.rows[0],
      byDepartment: byDeptRes.rows,
      byStatus: byStatusRes.rows,
      byUrgency: byUrgencyRes.rows,
      byLanguage: byLanguageRes.rows,
      mapPoints: mapPointsRes.rows,
      incidents: incidentsRes.rows,
      officerCalibrations: feedbackRes.rows[0]?.total_calibrations || 0,
    });
  } catch (err) {
    console.error('GET /api/analytics error:', err);
    return NextResponse.json({ error: 'Failed to load analytics' }, { status: 500 });
  }
}
