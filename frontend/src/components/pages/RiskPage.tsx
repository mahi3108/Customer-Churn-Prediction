'use client';

import { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import StatCard from '@/components/ui/StatCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api, RiskAnalysis } from '@/lib/api';
import { AlertTriangle, Shield, Users } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function RiskPage() {
  const [data, setData] = useState<RiskAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterRisk, setFilterRisk] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    api.getRiskCustomers()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="text-center py-20 text-red-400">Error: {error}</div>;
  if (!data) return null;

  const filteredCustomers = data.top_risk_customers.filter(
    (c) => filterRisk === 'all' || c.risk_category === filterRisk
  );

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = filteredCustomers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const riskPieData = [
    { name: 'High', value: data.high_risk_count },
    { name: 'Medium', value: data.medium_risk_count },
    { name: 'Low', value: data.low_risk_count },
  ];

  const getRetention = (c: typeof data.top_risk_customers[0]) => {
    const recs = [];
    if (c.contract === 'Month-to-month') recs.push('Upgrade to yearly contract');
    if (c.monthly_charges > 70) recs.push('Offer discount or bundle');
    if (c.tenure < 12) recs.push('Engage with onboarding program');
    if (recs.length === 0) recs.push('Monitor and maintain quality');
    return recs;
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Customer Risk Analysis</h2>
        <p className="text-navy-400 text-sm mt-1">Identify and manage at-risk customers</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard title="High Risk" value={data.high_risk_count} icon={<AlertTriangle className="w-5 h-5" />} color="red" subtitle="≥70% churn probability" />
        <StatCard title="Medium Risk" value={data.medium_risk_count} icon={<Shield className="w-5 h-5" />} color="yellow" subtitle="40-69% churn probability" />
        <StatCard title="Low Risk" value={data.low_risk_count} icon={<Users className="w-5 h-5" />} color="green" subtitle="<40% churn probability" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card title="Risk Distribution" className="lg:col-span-1">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={riskPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                <Cell fill="#f03e3e" />
                <Cell fill="#fab005" />
                <Cell fill="#40c057" />
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Key Churn Factors" subtitle="Common patterns in high-risk customers" className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { factor: 'Month-to-month contracts', desc: 'No long-term commitment increases flexibility to leave' },
              { factor: 'High monthly charges', desc: 'Customers paying above average are more price-sensitive' },
              { factor: 'Short tenure', desc: 'New customers haven\'t built strong loyalty yet' },
              { factor: 'No tech support/security', desc: 'Lacking support services reduces engagement' },
              { factor: 'Electronic check payment', desc: 'Manual payment method indicates lower engagement' },
              { factor: 'Fiber optic service', desc: 'Higher expectations may lead to more dissatisfaction' },
            ].map((item, i) => (
              <div key={i} className="bg-navy-800/50 rounded-lg p-3">
                <p className="text-sm font-medium text-white">{item.factor}</p>
                <p className="text-xs text-navy-400 mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Customer Table */}
      <Card title="At-Risk Customers" subtitle={`Showing ${filteredCustomers.length} customers`}
        headerAction={
          <div className="flex gap-2">
            {['all', 'High', 'Medium', 'Low'].map((r) => (
              <button key={r} onClick={() => { setFilterRisk(r); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                  filterRisk === r ? 'bg-blue-600 text-white' : 'bg-navy-800 text-navy-300 hover:bg-navy-700'
                }`}>{r === 'all' ? 'All' : r}</button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy-700">
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Customer ID</th>
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Risk</th>
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Churn Prob.</th>
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Tenure</th>
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Monthly $</th>
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Contract</th>
                <th className="text-left py-3 px-3 text-navy-300 font-medium">Recommendations</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCustomers.map((c, i) => (
                <tr key={i} className="border-b border-navy-800 hover:bg-navy-800/50">
                  <td className="py-2.5 px-3 text-white font-mono text-xs">{c.customer_id}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      c.risk_category === 'High' ? 'bg-red-500/20 text-red-400' :
                      c.risk_category === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>{c.risk_category}</span>
                  </td>
                  <td className="py-2.5 px-3 text-white">{c.churn_probability}%</td>
                  <td className="py-2.5 px-3 text-navy-300">{c.tenure}mo</td>
                  <td className="py-2.5 px-3 text-navy-300">${c.monthly_charges}</td>
                  <td className="py-2.5 px-3 text-navy-300 text-xs">{c.contract}</td>
                  <td className="py-2.5 px-3 text-xs text-navy-400">
                    {getRetention(c).join('; ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-navy-700">
            <p className="text-xs text-navy-400">Page {currentPage} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1}
                className="px-3 py-1 rounded bg-navy-800 text-navy-300 text-xs hover:bg-navy-700 disabled:opacity-50">Previous</button>
              <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}
                className="px-3 py-1 rounded bg-navy-800 text-navy-300 text-xs hover:bg-navy-700 disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
