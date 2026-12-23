export interface ModuleSpec {
  id: string;
  number: string;
  title: string;
  category: 'Core' | 'Intelligence' | 'Citizen Experience' | 'Analytics';
  summary: string;
  route: string;
}

export const MODULES_CATALOG: ModuleSpec[] = [
  { id: 'm01', number: '01', title: 'Petition Ingestion and Validation', category: 'Core', summary: 'Accepts text, voice, PDF, Word (.docx), and image submissions with validation.', route: '/citizen' },
  { id: 'm02', number: '02', title: 'Text Preprocessing and Language Handling', category: 'Core', summary: 'Cleans, normalizes, tokenizes, and detects English & Indian languages.', route: '/citizen' },
  { id: 'm03', number: '03', title: 'AI-Based Department Classification', category: 'Core', summary: 'Predicts responsible government department with confidence scoring.', route: '/officer' },
  { id: 'm04', number: '04', title: 'Urgency and Priority Scoring', category: 'Core', summary: 'Computes 0-100 priority scores and assigns Low/Medium/High/Critical levels.', route: '/officer' },
  { id: 'm05', number: '05', title: 'Duplicate Grievance Detection and Clustering', category: 'Core', summary: 'Detects similar complaints via text similarity and links duplicates.', route: '/officer' },
  { id: 'm06', number: '06', title: 'Location and Entity Extraction', category: 'Core', summary: 'Extracts wards, streets, landmarks, pin codes, and service entities.', route: '/officer' },
  { id: 'm07', number: '07', title: 'Dataset Preparation and Department Mapping', category: 'Core', summary: 'Maps complaint taxonomies to structured PostgreSQL department SLAs.', route: '/admin' },
  { id: 'm08', number: '08', title: 'Analytics Dashboard', category: 'Analytics', summary: 'Visualizes KPIs, category stats, status counts, and department performance.', route: '/admin' },
  { id: 'm09', number: '09', title: 'Officer Review and Feedback Loop', category: 'Core', summary: 'Lets officers verify or correct AI predictions and log calibration feedback.', route: '/officer' },
  { id: 'm10', number: '10', title: 'Reports, Export and Deployment', category: 'Analytics', summary: 'Exports full grievance datasets as CSV/JSON reports for administration.', route: '/admin' },
  { id: 'm11', number: '11', title: 'Incident-Level Duplicate Intelligence', category: 'Intelligence', summary: 'Groups multiple citizen petitions into shared real-world civic incidents.', route: '/admin' },
  { id: 'm12', number: '12', title: 'Multi-Factor Public Impact Priority Engine', category: 'Intelligence', summary: 'Weights severity keywords, schools/hospitals, and cluster size.', route: '/officer' },
  { id: 'm13', number: '13', title: 'Historical Grievance Resolution Recommendation', category: 'Intelligence', summary: 'Recommends proven resolution steps from past closed petitions.', route: '/officer' },
  { id: 'm14', number: '14', title: 'Resolution Delay Prediction', category: 'Intelligence', summary: 'Predicts resolution hours and flags Low/Medium/High SLA delay risks.', route: '/admin' },
  { id: 'm15', number: '15', title: 'AI-Powered Multimodal Petition Creation', category: 'Intelligence', summary: 'Unified studio for text, voice mic, PDF, Word, and image uploads.', route: '/citizen' },
  { id: 'm16', number: '16', title: 'Interactive AI Petition Clarification', category: 'Intelligence', summary: 'Detects missing location/duration/impact and asks follow-up questions.', route: '/citizen' },
  { id: 'm17', number: '17', title: 'Intelligent Prioritisation, Flagging & Auto-Routing', category: 'Intelligence', summary: 'Flags critical hazards and routes petitions directly to departments.', route: '/officer' },
  { id: 'm18', number: '18', title: 'Multilingual Indian Language Support', category: 'Intelligence', summary: 'Supports Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, and Gujarati.', route: '/citizen' },
  { id: 'm19', number: '19', title: 'Real-Time Petition Status Tracking & Notifications', category: 'Citizen Experience', summary: 'Live timeline tracking and automated status-change alerts.', route: '/track' },
  { id: 'm20', number: '20', title: 'Image Evidence Verification & Authenticity Screening', category: 'Citizen Experience', summary: 'Screens uploaded photos for quality, duplication, and manipulation risk.', route: '/officer' },
  { id: 'm21', number: '21', title: 'Citizen Resolution Confirmation & Reopening', category: 'Citizen Experience', summary: 'Lets citizens confirm closure or reopen unresolved grievances.', route: '/citizen' },
  { id: 'm22', number: '22', title: 'AI-Based Petition-to-Action Plan Generator', category: 'Citizen Experience', summary: 'Generates tailored field inspection checklists for officers.', route: '/officer' },
  { id: 'm23', number: '23', title: 'Citizen Satisfaction Score', category: 'Citizen Experience', summary: 'Collects 1-5 star citizen ratings and tracks service quality.', route: '/admin' },
  { id: 'm24', number: '24', title: 'Unique Petition Reference QR Code', category: 'Citizen Experience', summary: 'Generates scannable QR codes linked to each petition tracker.', route: '/track' },
];
