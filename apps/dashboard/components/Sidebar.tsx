'use client';

interface Alarm {
  id: number;
  event: {
    id: number;
    sensorId: string;
    vibrationLevel: number;
    timestamp: string;
  };
  timestamp: Date;
}

interface SidebarProps {
  filters: {
    vibrationThreshold: number;
    timeRange: number;
    showHighOnly: boolean;
  };
  onFiltersChange: (filters: SidebarProps['filters']) => void;
  stats: {
    total: number;
    highVibration: number;
    avgVibration: number;
    maxVibration: number;
  };
  alarms: Alarm[];
}

export default function Sidebar({ filters, onFiltersChange, stats, alarms }: SidebarProps) {
  return (
    <div className="w-80 bg-white shadow-lg p-6 overflow-y-auto flex flex-col">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Kontrol Paneli</h2>

      {/* Zaman Aralığı - Üstte */}
      <div className="mb-6 pb-6 border-b border-gray-200">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Zaman Aralığı (dakika)
        </label>
        <select
          value={filters.timeRange}
          onChange={(e) =>
            onFiltersChange({ ...filters, timeRange: parseInt(e.target.value) })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value={1}>Son 1 dakika</option>
          <option value={5}>Son 5 dakika</option>
          <option value={15}>Son 15 dakika</option>
          <option value={30}>Son 30 dakika</option>
          <option value={60}>Son 1 saat</option>
        </select>
      </div>

      {/* İstatistik Kartları */}
      <div className="space-y-4 mb-6 flex-1">
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600">Toplam Olay</p>
          <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600">Yüksek Titreşim</p>
          <p className="text-2xl font-bold text-red-600">{stats.highVibration}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600">Ortalama Titreşim</p>
          <p className="text-2xl font-bold text-green-600">{stats.avgVibration.toFixed(2)}</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600">Maksimum Titreşim</p>
          <p className="text-2xl font-bold text-orange-600">{stats.maxVibration.toFixed(2)}</p>
        </div>
      </div>

      {/* Filtreler - Altta */}
      <div className="space-y-6 mt-auto pt-6 border-t border-gray-200">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Titreşim Eşiği: {filters.vibrationThreshold.toFixed(1)}
          </label>
          <input
            type="range"
            min="0"
            max="10"
            step="0.5"
            value={filters.vibrationThreshold}
            onChange={(e) =>
              onFiltersChange({ ...filters, vibrationThreshold: parseFloat(e.target.value) })
            }
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0</span>
            <span>10</span>
          </div>
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="highOnly"
            checked={filters.showHighOnly}
            onChange={(e) =>
              onFiltersChange({ ...filters, showHighOnly: e.target.checked })
            }
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="highOnly" className="ml-2 text-sm text-gray-700">
            Sadece yüksek titreşimleri göster (&gt; 5.0)
          </label>
        </div>
      </div>

      {/* Alarm Geçmişi */}
      {alarms.length > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Son Alarmlar ({alarms.length})
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {alarms.slice(0, 10).map((alarm) => (
              <div
                key={alarm.id}
                className={`p-2 rounded text-xs border-l-2 ${
                  alarm.event.vibrationLevel >= 8.0
                    ? 'border-red-600 bg-red-50'
                    : 'border-orange-500 bg-orange-50'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-gray-800">{alarm.event.sensorId}</p>
                    <p className="text-gray-600">
                      {alarm.event.vibrationLevel.toFixed(2)}
                    </p>
                  </div>
                  <span className="text-gray-500 text-xs">
                    {new Date(alarm.timestamp).toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Renk Açıklamaları */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Renk Kodları</h3>
        <div className="space-y-2 text-xs">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-500 rounded-full mr-2"></div>
            <span>Normal (&lt; 5.0)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-orange-500 rounded-full mr-2"></div>
            <span>Orta (5.0 - 7.0)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-red-500 rounded-full mr-2"></div>
            <span>Yüksek (≥ 7.0)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

