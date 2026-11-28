'use client';

import { useState, useEffect } from 'react';
import { Users, UserX, UserCheck, TrendingDown, AlertTriangle } from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api, AnalyticsData } from '@/lib/api';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const COLORS = ['#4c6ef5', '#f03e3e', '#40c057', '#fab005', '#be4bdb', '#15aabf'];

export default function OverviewPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAnalytics()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="text-center py-20 text-red-400"><p>Error: {error}</p><p className="text-sm text-navy-400 mt-2">Make sure the backend is running on port 8000</p></div>;
  if (!data) return null;

  const { overview, risk_analysis } = data;

  const churnPieData = [
    { name: 'Stayed', value: overview.stayed },
    { name: 'Churned', value: overview.churned },
  ];

  const contractData = Object.entries(data.churn_by_contract).map(([k, v]) => ({
    name: k, Stayed: v.No, Churned: v.Yes,
  }));

  const riskPieData = [
    { name: 'High Risk', value: risk_analysis.high_risk_count },
    { name: 'Medium Risk', value: risk_analysis.medium_risk_count },
    { name: 'Low Risk', value: risk_analysis.low_risk_count },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Dashboard Overview</h2>
        <p className="text-navy-400 text-sm mt-1">Customer churn analytics at a glance</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatCard title="Total Customers" value={overview.total_customers.toLocaleString()} icon={<Users className="w-5 h-5" />} color="blue" />
        <StatCard title="Churned" value={overview.churned.toLocaleString()} icon={<UserX className="w-5 h-5" />} color="red" />
        <StatCard title="Stayed" value={overview.stayed.toLocaleString()} icon={<UserCheck className="w-5 h-5" />} color="green" />
        <StatCard title="Churn Rate" value={`${overview.churn_rate}%`} icon={<TrendingDown className="w-5 h-5" />} color="yellow" />
        <StatCard title="High Risk" value={risk_analysis.high_risk_count.toLocaleString()} icon={<AlertTriangle className="w-5 h-5" />} color="purple" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card title="Churn Distribution" subtitle="Overall customer retention">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={churnPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}>
                {churnPieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Churn by Contract Type" subtitle="Contract-wise analysis">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={contractData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis dataKey="name" tick={{ fill: '#91a7ff', fontSize: 11 }} />
              <YAxis tick={{ fill: '#91a7ff', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
              <Legend />
              <Bar dataKey="Stayed" fill="#4c6ef5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Churned" fill="#f03e3e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Risk Distribution" subtitle="Customer risk categories">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={riskPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}>
                <Cell fill="#f03e3e" />
                <Cell fill="#fab005" />
                <Cell fill="#40c057" />
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Top At-Risk Customers Table */}
      <Card title="Top At-Risk Customers" subtitle="Customers with highest churn probability">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy-700">
                <th className="text-left py-3 px-4 text-navy-300 font-medium">Customer ID</th>
                <th className="text-left py-3 px-4 text-navy-300 font-medium">Risk</th>
                <th className="text-left py-3 px-4 text-navy-300 font-medium">Churn Probability</th>
                <th className="text-left py-3 px-4 text-navy-300 font-medium">Tenure</th>
                <th className="text-left py-3 px-4 text-navy-300 font-medium">Monthly Charges</th>
                <th className="text-left py-3 px-4 text-navy-300 font-medium">Contract</th>
              </tr>
            </thead>
            <tbody>
              {risk_analysis.top_risk_customers.slice(0, 10).map((c, i) => (
                <tr key={i} className="border-b border-navy-800 hover:bg-navy-800/50">
                  <td className="py-3 px-4 text-white font-mono text-xs">{c.customer_id}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      c.risk_category === 'High' ? 'bg-red-500/20 text-red-400' :
                      c.risk_category === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>{c.risk_category}</span>
                  </td>
                  <td className="py-3 px-4 text-white">{c.churn_probability}%</td>
                  <td className="py-3 px-4 text-navy-300">{c.tenure} months</td>
                  <td className="py-3 px-4 text-navy-300">${c.monthly_charges}</td>
                  <td className="py-3 px-4 text-navy-300">{c.contract}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
