import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await ensureSeeded();
    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') || 'csv';

    const res = await query(
      `SELECT reference_id, title, citizen_name, detected_language, input_mode,
              predicted_category, department_code, urgency_level, priority_score,
              delay_risk, estimated_resolution_hours, status, ward, location_text,
              satisfaction_rating, created_at
       FROM petitions
       ORDER BY created_at DESC`
    );

    if (format === 'json') {
      return new NextResponse(JSON.stringify(res.rows, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment; filename="civicpulse-petitions-report.json"',
        },
      });
    }

    const headers = [
      'reference_id',
      'title',
      'citizen_name',
      'detected_language',
      'input_mode',
      'predicted_category',
      'department_code',
      'urgency_level',
      'priority_score',
      'delay_risk',
      'estimated_resolution_hours',
      'status',
      'ward',
      'location_text',
      'satisfaction_rating',
      'created_at',
    ];

    const escapeCsv = (val: unknown) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvRows = [
      headers.join(','),
      ...res.rows.map((row) => headers.map((h) => escapeCsv(row[h])).join(',')),
    ];

    return new NextResponse(csvRows.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="civicpulse-petitions-report.csv"',
      },
    });
  } catch (err) {
    console.error('Export error:', err);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
