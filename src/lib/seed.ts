import QRCode from 'qrcode';
import { query } from './db';
import { hashPassword } from './auth';

let seededOnce = false;

export async function ensureSeeded(): Promise<void> {
  if (seededOnce) return;

  const { rows } = await query<{ count: string }>('SELECT COUNT(*)::text as count FROM petitions');
  if (parseInt(rows[0]?.count || '0', 10) > 0) {
    seededOnce = true;
    return;
  }

  // 1. Seed Departments
  const depts = [
    ['WATER', 'Water Supply & Metro Water Board', 'Drinking water pipelines, borewells, contamination, and tankers', 24, 'Er. Kavitha Sundaram', 'water@civicpulse.gov.in'],
    ['ROADS', 'Roads & Public Works Department (PWD)', 'Potholes, road resurfacing, footpaths, and bridges', 72, 'Er. Rajeshwar Rao', 'roads@civicpulse.gov.in'],
    ['SANITATION', 'Solid Waste & Sanitation Department', 'Garbage collection, street sweeping, and waste bins', 24, 'Dr. Meenakshi Iyer', 'sanitation@civicpulse.gov.in'],
    ['ELECTRICITY', 'Electricity & Streetlight Utility', 'Power outages, transformers, live wires, and streetlights', 12, 'Er. Aravind Krishnan', 'power@civicpulse.gov.in'],
    ['DRAINAGE', 'Stormwater & Underground Drainage', 'Blocked sewers, manhole covers, waterlogging, and flooding', 36, 'Er. Senthil Nathan', 'drainage@civicpulse.gov.in'],
    ['HEALTH', 'Public Health & Vector Control', 'Mosquito fogging, dengue prevention, and public hygiene', 24, 'Dr. Priya Nair', 'health@civicpulse.gov.in'],
  ];

  for (const d of depts) {
    await query(
      `INSERT INTO departments (code, name, description, sla_hours, head_officer_name, contact_email)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (code) DO NOTHING`,
      d
    );
  }

  // 2. Seed Demo Users (Citizen, Officer, Admin)
  const demoPass = await hashPassword('Civic@2026');
  const citizenRes = await query<{ id: string }>(
    `INSERT INTO users (name, email, phone, password_hash, role, preferred_language)
     VALUES ('Ananya Sharma', 'citizen@civicpulse.gov.in', '+91 98401 22345', $1, 'citizen', 'en')
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [demoPass]
  );
  const officerRes = await query<{ id: string }>(
    `INSERT INTO users (name, email, phone, password_hash, role, department_code, preferred_language)
     VALUES ('Officer Vikramaditya', 'officer@civicpulse.gov.in', '+91 98401 55678', $1, 'officer', 'WATER', 'en')
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [demoPass]
  );
  await query(
    `INSERT INTO users (name, email, phone, password_hash, role, preferred_language)
     VALUES ('Admin Commissioner', 'admin@civicpulse.gov.in', '+91 98401 99000', $1, 'admin', 'en')
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name`,
    [demoPass]
  );

  const citizenId = citizenRes.rows[0].id;
  const officerId = officerRes.rows[0].id;

  // 3. Seed Incident Clusters (Module 11)
  const inc1 = await query<{ id: string }>(
    `INSERT INTO incidents (title, department_code, location_text, ward, latitude, longitude, complaint_count, severity_score, status)
     VALUES ('Adyar Main Pipeline Burst & Contamination', 'WATER', '4th Main Road, Adyar', 'Ward 13 - Adyar', 13.0012, 80.2565, 3, 92, 'Active')
     RETURNING id`
  );
  const inc2 = await query<{ id: string }>(
    `INSERT INTO incidents (title, department_code, location_text, ward, latitude, longitude, complaint_count, severity_score, status)
     VALUES ('Anna Nagar 2nd Avenue Sinkhole & Potholes', 'ROADS', '2nd Avenue, Anna Nagar', 'Ward 8 - Anna Nagar', 13.085, 80.2101, 2, 76, 'Active')
     RETURNING id`
  );

  const samplePetitions = [
    {
      ref: 'PET-2026-1001',
      title: 'Burst drinking water pipeline flooding 4th Main Road',
      text: 'Main drinking water pipeline burst near Government School on 4th Main Road, Adyar since yesterday night. Dirty sewage-mixed water is entering residential sumps affecting 60 families.',
      translated: 'Main drinking water pipeline burst near Government School on 4th Main Road, Adyar since yesterday night. Dirty sewage-mixed water is entering residential sumps affecting 60 families.',
      lang: 'English',
      mode: 'image',
      loc: '4th Main Road, Adyar',
      ward: 'Ward 13 - Adyar',
      lat: 13.0014,
      lng: 80.2568,
      cat: 'Water Supply & Pipeline',
      dept: 'WATER',
      urgency: 'Critical',
      score: 94,
      flagged: true,
      incId: inc1.rows[0].id,
      status: 'In Progress',
      delay: 'Medium',
      hours: 18,
      resNotes: null,
      rating: null,
      img: {
        hasImage: true,
        fileName: 'adyar_pipe_burst.jpg',
        fileSizeBytes: 428100,
        mimeType: 'image/jpeg',
        qualityScore: 92,
        relevanceScore: 95,
        isDuplicateImage: false,
        manipulationRisk: 'Low',
        flags: [],
        verdict: 'Verified',
      },
    },
    {
      ref: 'PET-2026-1002',
      title: 'Sparking transformer & fallen live wire near Velachery Bus Stand',
      text: 'High voltage transformer sparking heavily and one live cable snapped near Velachery Bus Stand. Immediate electrocution danger for commuters and school children.',
      translated: 'High voltage transformer sparking heavily and one live cable snapped near Velachery Bus Stand. Immediate electrocution danger for commuters and school children.',
      lang: 'English',
      mode: 'voice',
      loc: 'Velachery Main Road, near Bus Stand',
      ward: 'Ward 14 - Velachery',
      lat: 12.9818,
      lng: 80.2185,
      cat: 'Power Outage & Electrical Hazard',
      dept: 'ELECTRICITY',
      urgency: 'Critical',
      score: 97,
      flagged: true,
      incId: null,
      status: 'Routed',
      delay: 'Low',
      hours: 6,
      resNotes: null,
      rating: null,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
    {
      ref: 'PET-2026-1003',
      title: 'अन्ना नगर में सड़क पर बड़े गड्ढे और जलभराव',
      text: 'अन्ना नगर 2nd एवेन्यू में भारी बारिश के बाद सड़क पर बड़े गड्ढे हो गए हैं और पानी भरा है। कई दोपहिया वाहन फिसल चुके हैं।',
      translated: '[IndicTrans2 Translated from Hindi (Devanagari)]: Deep potholes and waterlogging on 2nd Avenue, Anna Nagar after rain causing two-wheeler accidents.',
      lang: 'Hindi (Devanagari)',
      mode: 'text',
      loc: '2nd Avenue, Anna Nagar',
      ward: 'Ward 8 - Anna Nagar',
      lat: 13.0854,
      lng: 80.2104,
      cat: 'Road Damage & Potholes',
      dept: 'ROADS',
      urgency: 'High',
      score: 78,
      flagged: true,
      incId: inc2.rows[0].id,
      status: 'Under Review',
      delay: 'High',
      hours: 84,
      resNotes: null,
      rating: null,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
    {
      ref: 'PET-2026-1004',
      title: 'தி.நகர் பகுதியில் குப்பை அகற்றப்படாமல் துர்நாற்றம்',
      text: 'தி.நகர் உஸ்மான் சாலை அருகே கடந்த 5 நாட்களாக குப்பை தொட்டி நிரம்பி வழிகிறது. உடனடியாக சுத்தம் செய்யவும்.',
      translated: '[IndicTrans2 Translated from Tamil]: Garbage bin overflowing near Usman Road, T. Nagar for the past 5 days causing foul smell.',
      lang: 'Tamil',
      mode: 'pdf',
      loc: 'Usman Road, T. Nagar',
      ward: 'Ward 10 - T. Nagar',
      lat: 13.0419,
      lng: 80.2345,
      cat: 'Sanitation & Garbage Collection',
      dept: 'SANITATION',
      urgency: 'High',
      score: 71,
      flagged: true,
      incId: null,
      status: 'Resolved',
      delay: 'Low',
      hours: 16,
      resNotes: 'Compactor vehicle cleared 2.4 tons of waste, bin replaced, and perimeter disinfected with bleaching powder.',
      rating: 5,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
    {
      ref: 'PET-2026-1005',
      title: 'Open stormwater manhole overflowing in Mylapore',
      text: 'Stormwater drain manhole cover broken and sewage overflowing onto Luz Church Road, Mylapore near temple entrance.',
      translated: 'Stormwater drain manhole cover broken and sewage overflowing onto Luz Church Road, Mylapore near temple entrance.',
      lang: 'English',
      mode: 'word',
      loc: 'Luz Church Road, Mylapore',
      ward: 'Ward 9 - Mylapore',
      lat: 13.0369,
      lng: 80.2679,
      cat: 'Drainage & Flooding',
      dept: 'DRAINAGE',
      urgency: 'High',
      score: 76,
      flagged: true,
      incId: null,
      status: 'Confirmed Closed',
      delay: 'Low',
      hours: 22,
      resNotes: 'Super-sucker jetting machine cleared silt blockage and installed heavy-duty RCC manhole cover.',
      rating: 5,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
    {
      ref: 'PET-2026-1006',
      title: 'Severe mosquito breeding and dengue cases in Guindy',
      text: 'Stagnant water in vacant plot behind Guindy Industrial Estate causing severe mosquito menace and 4 reported dengue cases in the street.',
      translated: 'Stagnant water in vacant plot behind Guindy Industrial Estate causing severe mosquito menace and 4 reported dengue cases in the street.',
      lang: 'English',
      mode: 'text',
      loc: 'Industrial Estate, Guindy',
      ward: 'Ward 12 - Guindy',
      lat: 13.0068,
      lng: 80.2208,
      cat: 'Public Health & Hygiene',
      dept: 'HEALTH',
      urgency: 'High',
      score: 81,
      flagged: true,
      incId: null,
      status: 'Resolved',
      delay: 'Low',
      hours: 20,
      resNotes: 'Thermal fogging completed across 3 streets and larvicide sprayed in stagnant pools.',
      rating: 4,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
    {
      ref: 'PET-2026-1007',
      title: 'Contaminated tap water in Adyar 4th Main Road',
      text: 'Tap water smells like drainage in 4th Main Road Adyar apartments since yesterday.',
      translated: 'Tap water smells like drainage in 4th Main Road Adyar apartments since yesterday.',
      lang: 'English',
      mode: 'text',
      loc: '4th Main Road, Adyar',
      ward: 'Ward 13 - Adyar',
      lat: 13.0019,
      lng: 80.2561,
      cat: 'Water Supply & Pipeline',
      dept: 'WATER',
      urgency: 'Critical',
      score: 89,
      flagged: true,
      incId: inc1.rows[0].id,
      status: 'AI Triaged',
      delay: 'Medium',
      hours: 24,
      resNotes: null,
      rating: null,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
    {
      ref: 'PET-2026-1008',
      title: 'Non-functional streetlights along Kodambakkam High Road',
      text: 'Twelve consecutive LED streetlights are not working on Kodambakkam High Road making evening commute unsafe for pedestrians.',
      translated: 'Twelve consecutive LED streetlights are not working on Kodambakkam High Road making evening commute unsafe for pedestrians.',
      lang: 'English',
      mode: 'text',
      loc: 'Kodambakkam High Road',
      ward: 'Ward 11 - Kodambakkam',
      lat: 13.0522,
      lng: 80.2259,
      cat: 'Power Outage & Electrical Hazard',
      dept: 'ELECTRICITY',
      urgency: 'Medium',
      score: 56,
      flagged: false,
      incId: null,
      status: 'Confirmed Closed',
      delay: 'Low',
      hours: 10,
      resNotes: 'Replaced faulty timer relay and 4 damaged LED drivers along the feeder.',
      rating: 4,
      img: { hasImage: false, qualityScore: 0, relevanceScore: 0, isDuplicateImage: false, manipulationRisk: 'Low', flags: [], verdict: 'No Image Provided' },
    },
  ];

  for (const p of samplePetitions) {
    const qrDataUrl = await QRCode.toDataURL(`https://civicpulse.local/track/${p.ref}`, {
      width: 220,
      margin: 1,
    });
    const inserted = await query<{ id: string }>(
      `INSERT INTO petitions (
        reference_id, citizen_id, citizen_name, citizen_phone, title, original_text,
        translated_text, detected_language, input_mode, extracted_entities, location_text,
        ward, latitude, longitude, predicted_category, department_code, assigned_officer_id,
        urgency_level, priority_score, is_flagged, impact_factors, incident_id,
        image_screening, ai_action_plan, estimated_resolution_hours, delay_risk,
        status, resolution_notes, citizen_confirmed, satisfaction_rating, qr_code_data_url,
        resolved_at
      ) VALUES (
        $1, $2, 'Ananya Sharma', '+91 98401 22345', $3, $4,
        $5, $6, $7, $8::jsonb, $9,
        $10, $11, $12, $13, $14, $15,
        $16, $17, $18, $19::jsonb, $20,
        $21::jsonb, $22::jsonb, $23, $24,
        $25, $26, $27, $28, $29,
        $30
      ) RETURNING id`,
      [
        p.ref,
        citizenId,
        p.title,
        p.text,
        p.translated,
        p.lang,
        p.mode,
        JSON.stringify({ locations: [p.ward], services: [p.cat], landmarks: [], pinCodes: [], durationMentioned: '24 hours' }),
        p.loc,
        p.ward,
        p.lat,
        p.lng,
        p.cat,
        p.dept,
        officerId,
        p.urgency,
        p.score,
        p.flagged,
        JSON.stringify({ severityKeywords: [p.urgency.toLowerCase()], publicImpactArea: true, clusterMultiplier: 1.15, explanation: `AI priority ${p.score}/100` }),
        p.incId,
        JSON.stringify(p.img),
        JSON.stringify([
          'Verify location and inspect reported civic asset.',
          'Coordinate ward field crew with safety equipment.',
          'Capture post-resolution photo and notify citizen.',
        ]),
        p.hours,
        p.delay,
        p.status,
        p.resNotes,
        p.status === 'Confirmed Closed' ? true : null,
        p.rating,
        qrDataUrl,
        p.status === 'Resolved' || p.status === 'Confirmed Closed' ? new Date() : null,
      ]
    );

    const pid = inserted.rows[0].id;
    await query(
      `INSERT INTO petition_timeline (petition_id, actor_id, actor_name, actor_role, action, notes)
       VALUES ($1, $2, 'Ananya Sharma', 'citizen', 'Petition Submitted', $3)`,
      [pid, citizenId, `Submitted via ${p.mode.toUpperCase()} channel in ${p.lang}`]
    );
    await query(
      `INSERT INTO petition_timeline (petition_id, actor_name, actor_role, action, notes)
       VALUES ($1, 'CivicPulse AI Triage Engine', 'system', 'AI Triaged & Routed', $2)`,
      [pid, `Classified to ${p.dept} with ${p.urgency} urgency (Score ${p.score}/100)`]
    );
  }

  await query(
    `INSERT INTO notifications (user_id, reference_id, title, message)
     VALUES ($1, 'PET-2026-1001', 'Crew Dispatched for Water Pipeline Burst', 'Water Supply Board has assigned Junior Engineer to 4th Main Road, Adyar.')`,
    [citizenId]
  );

  seededOnce = true;
}
