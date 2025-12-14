'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface StatsChartProps {
  data: Array<{
    time: string;
    total: number;
    high: number;
    avg: number;
  }>;
}

export default function StatsChart({ data }: StatsChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-32 flex items-center justify-center text-gray-500 text-sm">
        Veri yok
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="time" 
          tick={{ fontSize: 10 }}
          angle={-45}
          textAnchor="end"
          height={40}
        />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '5px' }} />
        <Line 
          type="monotone" 
          dataKey="total" 
          stroke="#3b82f6" 
          name="Toplam" 
          strokeWidth={2}
          dot={false}
        />
        <Line 
          type="monotone" 
          dataKey="high" 
          stroke="#ef4444" 
          name="Yüksek" 
          strokeWidth={2}
          dot={false}
        />
        <Line 
          type="monotone" 
          dataKey="avg" 
          stroke="#22c55e" 
          name="Ortalama" 
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

