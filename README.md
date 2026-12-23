# CivicPulse-AI – Citizen Grievance Management Platform

## Project Overview

CivicPulse-AI is a web-based citizen grievance management platform designed to simplify the process of reporting, managing, tracking, and analyzing public complaints.

The platform connects citizens with government departments through a centralized system. It provides dedicated interfaces for citizens, officers, and administrators to support grievance submission, automated complaint classification, priority assessment, location-based identification, and complaint tracking.

## Problem Statement

Citizens often face difficulties reporting public infrastructure and service-related issues, tracking complaint progress, and reaching the appropriate government departments.

Traditional grievance management processes can involve delays, limited transparency, and difficulty prioritizing complaints.

CivicPulse-AI aims to address these challenges through a centralized digital platform that improves complaint accessibility, organization, and monitoring.

## Key Features

### 1. Citizen Module
- Citizen registration and login.
- Submit public grievances and petitions.
- Track submitted complaints.
- View complaint-related information.

### 2. Automated Grievance Triage
- Keyword-based grievance classification.
- Department identification.
- Complaint priority and urgency assessment.
- Detection of potentially duplicate complaints.
- Identification of missing complaint information.
- Historical grievance-based recommendations.

### 3. GIS-Based Location Identification
- Location and ward identification.
- Geographic coordinates for supported locations.
- Map-based grievance visualization using Leaflet.

### 4. Officer Module
- Dedicated officer interface.
- Access to grievance-related information.
- Department-oriented complaint management.

### 5. Admin Module
- Administrative dashboard.
- Grievance analytics.
- Complaint monitoring and reporting.

### 6. Complaint Tracking
- Complaint reference-based tracking.
- Individual complaint tracking pages.
- Notification-related API support.

### 7. Reporting and Analytics
- Grievance analytics endpoints.
- Dashboard statistics.
- Report export functionality.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React.js, TypeScript |
| Styling | CSS, Tailwind CSS |
| Backend | Next.js API Routes |
| Database | PostgreSQL |
| Database Connectivity | Node.js PostgreSQL (pg) |
| Authentication | JWT, JOSE |
| Password Security | bcryptjs |
| Maps | Leaflet |
| Icons | Lucide React |
| Document Processing | Mammoth |
| QR Code | qrcode |
| Code Quality | ESLint |

## Project Structure

```text
CivicPulse-AI/
│
├── public/
│
├── sql/
│   └── schema.sql
│
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── api/
│   │   │   ├── analytics/
│   │   │   ├── auth/
│   │   │   ├── health/
│   │   │   ├── notifications/
│   │   │   ├── petitions/
│   │   │   └── reports/
│   │   ├── citizen/
│   │   ├── officer/
│   │   └── track/
│   │
│   ├── components/
│   │   ├── GisMap.tsx
│   │   └── Navbar.tsx
│   │
│   └── lib/
│       ├── ai-engine.ts
│       ├── auth.ts
│       ├── db.ts
│       ├── modules-catalog.ts
│       └── seed.ts
│
├── .gitignore
├── package.json
├── package-lock.json
├── next.config.ts
└── tsconfig.json
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- PostgreSQL
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/Gunashri04/CivicPulse-AI.git
cd CivicPulse-AI
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env.local` file in the project root.

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_random_secret
```

Replace the placeholders with your own configuration.

Do not upload `.env.local` or expose database credentials and authentication secrets.

### Step 4: Configure PostgreSQL

Create the required PostgreSQL database and execute the SQL schema provided in:

```text
sql/schema.sql
```

Ensure that the database connection is configured correctly.

### Step 5: Run the Development Server

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build the application |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |

## Future Enhancements

- Integration with external language translation services.
- Improved grievance classification and analysis.
- Enhanced real-time complaint notifications.
- Additional GIS-based analytics.
- Integration with government grievance management services.
- Advanced reporting and monitoring dashboards.

## Project Objective

The primary objective of CivicPulse-AI is to create a centralized and accessible digital grievance management ecosystem that helps citizens report public issues and supports authorities in organizing, prioritizing, and monitoring complaints.

---

**Project:** CivicPulse-AI  
**Domain:** Civic Technology | Public Service Management  
**Repository:** [GitHub – CivicPulse-AI](https://github.com/Gunashri04/CivicPulse-AI)