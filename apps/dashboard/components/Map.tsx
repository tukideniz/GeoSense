'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

interface SensorEvent {
  id: number;
  sensorId: string;
  lat: number;
  lng: number;
  vibrationLevel: number;
  timestamp: string;
}

interface MapProps {
  events: SensorEvent[];
}

export default function Map({ events }: MapProps) {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || !mapContainerRef.current || mapRef.current) return;

    import('leaflet').then((L) => {
      const map = L.default.map(mapContainerRef.current!).setView([39.9334, 32.8597], 6);

      L.default.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      mapRef.current = map;

      return () => {
        map.remove();
      };
    });
  }, [isClient]);

  useEffect(() => {
    if (!isClient || !mapRef.current) return;

    import('leaflet').then((L) => {
      // Tüm marker'ları temizle
      mapRef.current.eachLayer((layer: any) => {
        if (layer instanceof L.default.Marker) {
          mapRef.current?.removeLayer(layer);
        }
      });

      // Sensör marker'larını ekle
      events.forEach((event) => {
        const getColor = (vibration: number) => {
          if (vibration >= 7.0) return '#ef4444';
          if (vibration >= 5.0) return '#f97316';
          return '#22c55e';
        };

        const icon = L.default.divIcon({
          className: 'custom-marker',
          html: `<div style="
            width: 16px;
            height: 16px;
            background-color: ${getColor(event.vibrationLevel)};
            border: 2px solid white;
            border-radius: 50%;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          "></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        const marker = L.default.marker([event.lat, event.lng], { icon }).addTo(mapRef.current!);

        const popupContent = `
          <div style="padding: 8px; min-width: 150px;">
            <h3 style="font-weight: bold; margin-bottom: 4px; font-size: 14px;">${event.sensorId}</h3>
            <p style="margin: 4px 0; font-size: 12px; color: #666;">
              Titreşim: <span style="font-weight: 600;">${event.vibrationLevel.toFixed(2)}</span>
            </p>
            <p style="margin: 4px 0; font-size: 11px; color: #999;">
              ${new Date(event.timestamp).toLocaleString('tr-TR')}
            </p>
            ${event.vibrationLevel > 5.0 ? '<p style="margin-top: 4px; font-size: 11px; color: #ef4444; font-weight: 600;">⚠️ Yüksek Titreşim!</p>' : ''}
          </div>
        `;

        marker.bindPopup(popupContent);
      });
    });
  }, [events, isClient]);

  if (!isClient) {
    return (
      <div style={{ height: '100%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Harita yükleniyor...</p>
        </div>
      </div>
    );
  }

  return <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />;
}

