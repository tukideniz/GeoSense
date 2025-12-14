'use client';

import { useEffect, useState, useMemo } from 'react';
import Map from '@/components/Map';
import Sidebar from '@/components/Sidebar';

interface SensorEvent {
  id: number;
  sensorId: string;
  lat: number;
  lng: number;
  vibrationLevel: number;
  timestamp: string;
}


const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function Dashboard() {
  const [events, setEvents] = useState<SensorEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    vibrationThreshold: 0,
    timeRange: 5,
    showHighOnly: false,
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [alarms, setAlarms] = useState<Array<{ id: number; event: SensorEvent; timestamp: Date }>>([]);

  const fetchEvents = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/sensors/events?minutes=${filters.timeRange}&limit=1000`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setEvents(data.events || []);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      setLoading(false);
    }
  };

  // Alarm tespiti - yüksek titreşimli yeni olayları kontrol et
  useEffect(() => {
    if (events.length === 0) return;

    // Daha önce alarm verilen event ID'lerini al
    const existingAlarmIds = new Set(alarms.map((a) => a.event.id));
    
    // Yeni yüksek titreşimli olayları bul
    const highVibrationEvents = events.filter(
      (e) => e.vibrationLevel >= 6.0 && !existingAlarmIds.has(e.id)
    );

    if (highVibrationEvents.length > 0) {
      const newAlarms = highVibrationEvents.map((event) => ({
        id: Date.now() + Math.random(),
        event,
        timestamp: new Date(),
      }));

      setAlarms((prev) => [...newAlarms, ...prev].slice(0, 50)); // Son 50 alarm

      // Her yeni alarm için 15 saniye sonra otomatik kapatma
      newAlarms.forEach((alarm) => {
        setTimeout(() => {
          setAlarms((prev) => prev.filter((a) => a.id !== alarm.id));
        }, 15000); // 15 saniye
      });

      // Tarayıcı bildirimi (izin varsa)
      if ('Notification' in window && Notification.permission === 'granted') {
        highVibrationEvents.forEach((event) => {
          new Notification(`🚨 Yüksek Titreşim Alarmı`, {
            body: `${event.sensorId}: ${event.vibrationLevel.toFixed(2)}`,
            icon: '/favicon.ico',
            tag: `alarm-${event.id}`,
          });
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 5000);
    return () => clearInterval(interval);
  }, [filters.timeRange]);

  // Bildirim izni iste
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Filtrelenmiş eventler
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (filters.showHighOnly && event.vibrationLevel <= 5.0) return false;
      if (event.vibrationLevel < filters.vibrationThreshold) return false;
      return true;
    });
  }, [events, filters]);

  // İstatistikler
  const stats = useMemo(() => {
    const filtered = filteredEvents;
    return {
      total: filtered.length,
      highVibration: filtered.filter((e) => e.vibrationLevel > 5.0).length,
      avgVibration:
        filtered.length > 0
          ? filtered.reduce((sum, e) => sum + e.vibrationLevel, 0) / filtered.length
          : 0,
      maxVibration:
        filtered.length > 0 ? Math.max(...filtered.map((e) => e.vibrationLevel)) : 0,
    };
  }, [filteredEvents]);

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-md p-4 z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
            <h1 className="text-2xl font-bold text-gray-800">GeoSense Dashboard</h1>
          </div>
          <div className="flex gap-4 text-sm">
            <div className="bg-blue-50 px-3 py-1 rounded">
              <span className="text-gray-600">Görünen: </span>
              <span className="font-bold text-blue-600">{filteredEvents.length}</span>
            </div>
            <div className="bg-red-50 px-3 py-1 rounded">
              <span className="text-gray-600">Yüksek: </span>
              <span className="font-bold text-red-600">{stats.highVibration}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Alarm Bildirimleri */}
      {alarms.length > 0 && (
        <div className="fixed top-20 right-4 z-[9999] space-y-2 max-w-sm pointer-events-none">
          {alarms.slice(0, 5).map((alarm) => (
            <div
              key={alarm.id}
              className={`bg-white shadow-2xl rounded-lg p-4 border-l-4 pointer-events-auto ${
                alarm.event.vibrationLevel >= 8.0
                  ? 'border-red-600 bg-red-50'
                  : alarm.event.vibrationLevel >= 6.0
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-yellow-400 bg-yellow-50'
              } animate-slide-in`}
              style={{ minWidth: '320px' }}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">
                      {alarm.event.vibrationLevel >= 8.0 ? '🚨' : '⚠️'}
                    </span>
                    <h3 className="font-bold text-gray-800">
                      {alarm.event.vibrationLevel >= 8.0
                        ? 'KRİTİK ALARM'
                        : 'Yüksek Titreşim'}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">{alarm.event.sensorId}</span>
                  </p>
                  <p className="text-sm text-gray-600">
                    Titreşim: <span className="font-bold">{alarm.event.vibrationLevel.toFixed(2)}</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(alarm.timestamp).toLocaleTimeString('tr-TR')}
                  </p>
                </div>
                <button
                  onClick={() => setAlarms((prev) => prev.filter((a) => a.id !== alarm.id))}
                  className="text-gray-400 hover:text-gray-600 ml-2"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {sidebarOpen && (
          <div className="flex-shrink-0">
            <Sidebar filters={filters} onFiltersChange={setFilters} stats={stats} alarms={alarms} />
          </div>
        )}

        {/* Map */}
        <div className="flex-1 relative">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Harita yükleniyor...</p>
              </div>
            </div>
          ) : (
            <Map events={filteredEvents} />
          )}
        </div>
      </div>
    </div>
  );
}
