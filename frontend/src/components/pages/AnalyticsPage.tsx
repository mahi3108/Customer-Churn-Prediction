'use client';

import { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api, AnalyticsData } from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

const COLORS = ['#4c6ef5', '#f03e3e', '#40c057', '#fab005', '#be4bdb', '#15aabf'];

type ChartFilter = 'gender' | 'contract' | 'payment' | 'internet' | 'tenure' | 'charges' | 'senior';

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<ChartFilter>('contract');

  useEffect(() => {
    api.getAnalytics()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="text-center py-20 text-red-400">Error: {error}</div>;
  if (!data) return null;

  const transformChurnData = (record: Record<string, { Yes: number; No: number }>) =>
    Object.entries(record).map(([name, v]) => ({
      name,
      Stayed: v.No,
      Churned: v.Yes,
      'Churn Rate': v.Yes + v.No > 0 ? Math.round((v.Yes / (v.Yes + v.No)) * 100) : 0,
    }));

  const filterOptions: { key: ChartFilter; label: string }[] = [
    { key: 'gender', label: 'Gender' },
    { key: 'contract', label: 'Contract' },
    { key: 'payment', label: 'Payment Method' },
    { key: 'internet', label: 'Internet Service' },
    { key: 'tenure', label: 'Tenure' },
    { key: 'charges', label: 'Monthly Charges' },
    { key: 'senior', label: 'Senior Citizen' },
  ];

  const getFilterData = () => {
    switch (filter) {
      case 'gender': return transformChurnData(data.churn_by_gender);
      case 'contract': return transformChurnData(data.churn_by_contract);
      case 'payment': return transformChurnData(data.churn_by_payment);
      case 'internet': return transformChurnData(data.churn_by_internet);
      case 'tenure': return transformChurnData(data.churn_by_tenure);
      case 'charges': return transformChurnData(data.churn_by_charges);
      case 'senior': return transformChurnData(data.churn_by_senior);
      default: return [];
    }
  };

  const chartData = getFilterData();

  // Service usage data
  const serviceData = data.service_analytics
    ? Object.entries(data.service_analytics).map(([svc, values]) => {
        const total = Object.values(values).reduce(
          (acc, v) => ({ yes: acc.yes + v.Yes, no: acc.no + v.No }),
          { yes: 0, no: 0 }
        );
        return {
          name: svc.replace(/([A-Z])/g, ' $1').trim(),
          'Churn Rate': total.yes + total.no > 0 ? Math.round((total.yes / (total.yes + total.no)) * 100) : 0,
        };
      })
    : [];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Customer Analytics</h2>
        <p className="text-navy-400 text-sm mt-1">Detailed churn analysis by customer segments</p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {filterOptions.map((opt) => (
          <button
            key={opt.key}
            onClick={() => setFilter(opt.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === opt.key
                ? 'bg-blue-600 text-white'
                : 'bg-navy-800 text-navy-300 hover:bg-navy-700 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Main Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card title={`Churn by ${filterOptions.find(o => o.key === filter)?.label}`} subtitle="Customer count breakdown">
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis dataKey="name" tick={{ fill: '#91a7ff', fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#91a7ff', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
              <Legend />
              <Bar dataKey="Stayed" fill="#4c6ef5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Churned" fill="#f03e3e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Churn Rate Comparison" subtitle="Churn percentage by category">
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis type="number" tick={{ fill: '#91a7ff', fontSize: 11 }} domain={[0, 100]} unit="%" />
              <YAxis dataKey="name" type="category" tick={{ fill: '#91a7ff', fontSize: 11 }} width={120} />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} formatter={(v: number) => `${v}%`} />
              <Bar dataKey="Churn Rate" fill="#be4bdb" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Additional Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Churn Distribution by Gender" subtitle="Gender-wise analysis">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={Object.entries(data.churn_by_gender).map(([name, v]) => ({ name, value: v.Yes }))}
                cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {Object.keys(data.churn_by_gender).map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Service-wise Churn Rate" subtitle="Churn rate across services">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={serviceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis dataKey="name" tick={{ fill: '#91a7ff', fontSize: 10 }} angle={-30} textAnchor="end" height={80} />
              <YAxis tick={{ fill: '#91a7ff', fontSize: 11 }} domain={[0, 50]} unit="%" />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} formatter={(v: number) => `${v}%`} />
              <Bar dataKey="Churn Rate" fill="#15aabf" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
