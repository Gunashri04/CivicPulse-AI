'use client';

import React, { useEffect, useRef } from 'react';

export interface GisMapPoint {
  id: string;
  reference_id: string;
  title: string;
  department_code: string;
  urgency_level: string;
  priority_score: number;
  status: string;
  ward: string;
  location_text: string;
  latitude: number;
  longitude: number;
}

export default function GisMap({ points }: { points: GisMapPoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import('leaflet').Map | null>(null);

  useEffect(() => {
    let active = true;

    async function initMap() {
      if (!containerRef.current) return;
      const L = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const centerLat = points[0]?.latitude || 13.05;
      const centerLng = points[0]?.longitude || 80.23;

      const map = L.map(containerRef.current).setView([centerLat, centerLng], 12);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const colorMap: Record<string, string> = {
        Critical: '#dc2626',
        High: '#ea580c',
        Medium: '#2563eb',
        Low: '#16a34a',
      };

      for (const p of points) {
        const color = colorMap[p.urgency_level] || '#4f46e5';
        const marker = L.circleMarker([p.latitude, p.longitude], {
          radius: p.urgency_level === 'Critical' ? 10 : 8,
          fillColor: color,
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.88,
        }).addTo(map);

        marker.bindPopup(`
          <div style="min-width:190px;font-size:12px;line-height:1.4;">
            <div style="font-weight:700;color:#0f172a;">${p.reference_id}</div>
            <div style="margin:2px 0;font-weight:600;">${p.title}</div>
            <div style="color:#475569;">${p.ward} • ${p.department_code}</div>
            <div style="margin-top:4px;">
              <span style="background:${color};color:#fff;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:700;">
                ${p.urgency_level} (${p.priority_score}/100)
              </span>
              <span style="margin-left:4px;color:#334155;">${p.status}</span>
            </div>
          </div>
        `);
      }
    }

    initMap();

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [points]);

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div ref={containerRef} className="h-[340px] sm:h-[420px] w-full" />
    </div>
  );
}
