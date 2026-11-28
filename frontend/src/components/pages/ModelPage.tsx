'use client';

import { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api, ModelPerformance, FeatureImportance } from '@/lib/api';
import { Trophy, Clock } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, LineChart, Line, RadarChart,
  Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

const MODEL_COLORS: Record<string, string> = {
  'Logistic Regression': '#4c6ef5',
  'Decision Tree': '#f03e3e',
  'Random Forest': '#40c057',
  'Gradient Boosting': '#fab005',
  'Extra Trees': '#be4bdb',
  'Voting Classifier': '#15aabf',
};

export default function ModelPage() {
  const [data, setData] = useState<ModelPerformance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedModel, setSelectedModel] = useState<string>('');

  useEffect(() => {
    api.getModelPerformance()
      .then((d) => {
        setData(d);
        setSelectedModel(d.best_model);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="text-center py-20 text-red-400">Error: {error}</div>;
  if (!data) return null;

  const modelNames = Object.keys(data.models);
  const comparisonData = modelNames.map((name) => ({
    name: name.length > 15 ? name.slice(0, 15) + '…' : name,
    fullName: name,
    Accuracy: data.models[name].accuracy,
    Precision: data.models[name].precision,
    Recall: data.models[name].recall,
    'F1-Score': data.models[name].f1_score,
    'ROC-AUC': data.models[name].roc_auc,
  }));

  const selectedMetrics = data.models[selectedModel];
  const cm = selectedMetrics?.confusion_matrix;

  // ROC curve data
  const rocData = selectedMetrics?.roc_curve
    ? selectedMetrics.roc_curve.fpr.map((fpr, i) => ({
        fpr,
        tpr: selectedMetrics.roc_curve.tpr[i],
      }))
    : [];

  // Feature importance
  const featureImportance = data.feature_importance?.Average?.slice(0, 15) || [];

  // SHAP
  const shapData = data.shap_summary?.slice(0, 15) || [];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Model Performance</h2>
        <p className="text-navy-400 text-sm mt-1">Comparison and evaluation of all trained models</p>
      </div>

      {/* Best Model Banner */}
      <div className="bg-gradient-to-r from-blue-600/20 to-indigo-600/20 border border-blue-500/30 rounded-xl p-5 mb-6 flex items-center gap-4">
        <div className="p-3 bg-amber-500/20 rounded-lg">
          <Trophy className="w-6 h-6 text-amber-400" />
        </div>
        <div>
          <p className="text-sm text-navy-300">Best Performing Model</p>
          <p className="text-xl font-bold text-white">{data.best_model}</p>
          <p className="text-sm text-navy-400 mt-0.5">
            ROC-AUC: <span className="text-blue-400 font-medium">{data.best_model_roc_auc}</span> • {data.selection_criterion}
          </p>
        </div>
      </div>

      {/* Model Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card title="Model Comparison" subtitle="Performance metrics across all models">
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis dataKey="name" tick={{ fill: '#91a7ff', fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#91a7ff', fontSize: 11 }} domain={[0, 1]} />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }}
                formatter={(v: number) => v.toFixed(4)} />
              <Legend />
              <Bar dataKey="Accuracy" fill="#4c6ef5" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Precision" fill="#40c057" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Recall" fill="#fab005" radius={[2, 2, 0, 0]} />
              <Bar dataKey="F1-Score" fill="#f03e3e" radius={[2, 2, 0, 0]} />
              <Bar dataKey="ROC-AUC" fill="#be4bdb" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Detailed Metrics Table */}
        <Card title="Detailed Metrics" subtitle="All models side-by-side">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-navy-700">
                  <th className="text-left py-2 px-2 text-navy-300">Model</th>
                  <th className="text-center py-2 px-2 text-navy-300">Acc</th>
                  <th className="text-center py-2 px-2 text-navy-300">Prec</th>
                  <th className="text-center py-2 px-2 text-navy-300">Rec</th>
                  <th className="text-center py-2 px-2 text-navy-300">F1</th>
                  <th className="text-center py-2 px-2 text-navy-300">AUC</th>
                  <th className="text-center py-2 px-2 text-navy-300">CV AUC</th>
                  <th className="text-center py-2 px-2 text-navy-300">Time</th>
                </tr>
              </thead>
              <tbody>
                {modelNames.map((name) => {
                  const m = data.models[name];
                  const isBest = name === data.best_model;
                  return (
                    <tr key={name} className={`border-b border-navy-800 cursor-pointer hover:bg-navy-800/50 ${
                      selectedModel === name ? 'bg-blue-600/10' : ''
                    } ${isBest ? 'font-medium' : ''}`}
                      onClick={() => setSelectedModel(name)}
                    >
                      <td className="py-2 px-2 text-white flex items-center gap-1">
                        {isBest && <Trophy className="w-3 h-3 text-amber-400" />}
                        {name.length > 18 ? name.slice(0, 18) + '…' : name}
                      </td>
                      <td className="py-2 px-2 text-center text-navy-200">{m.accuracy}</td>
                      <td className="py-2 px-2 text-center text-navy-200">{m.precision}</td>
                      <td className="py-2 px-2 text-center text-navy-200">{m.recall}</td>
                      <td className="py-2 px-2 text-center text-navy-200">{m.f1_score}</td>
                      <td className="py-2 px-2 text-center text-blue-400 font-medium">{m.roc_auc}</td>
                      <td className="py-2 px-2 text-center text-navy-200">{m.cv_roc_auc_mean}±{m.cv_roc_auc_std}</td>
                      <td className="py-2 px-2 text-center text-navy-400">{m.training_time_seconds}s</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Selected Model Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Confusion Matrix */}
        <Card title={`Confusion Matrix`} subtitle={selectedModel}>
          {cm && (
            <div className="flex justify-center">
              <div className="inline-block">
                <div className="text-xs text-navy-400 text-center mb-2">Predicted</div>
                <div className="flex">
                  <div className="flex flex-col justify-center mr-2">
                    <span className="text-xs text-navy-400 transform -rotate-90 origin-center whitespace-nowrap">Actual</span>
                  </div>
                  <div>
                    <div className="flex gap-1 mb-1">
                      <div className="w-20 text-center text-xs text-navy-400">No Churn</div>
                      <div className="w-20 text-center text-xs text-navy-400">Churn</div>
                    </div>
                    <div className="flex gap-1 mb-1">
                      <div className="w-20 h-16 bg-blue-600/30 border border-blue-500/40 rounded flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-white">{cm[0][0]}</span>
                        <span className="text-[10px] text-navy-400">TN</span>
                      </div>
                      <div className="w-20 h-16 bg-red-600/20 border border-red-500/30 rounded flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-white">{cm[0][1]}</span>
                        <span className="text-[10px] text-navy-400">FP</span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <div className="w-20 h-16 bg-red-600/20 border border-red-500/30 rounded flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-white">{cm[1][0]}</span>
                        <span className="text-[10px] text-navy-400">FN</span>
                      </div>
                      <div className="w-20 h-16 bg-green-600/30 border border-green-500/40 rounded flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-white">{cm[1][1]}</span>
                        <span className="text-[10px] text-navy-400">TP</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* ROC Curve */}
        <Card title="ROC Curve" subtitle={selectedModel}>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={rocData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis dataKey="fpr" tick={{ fill: '#91a7ff', fontSize: 10 }} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5, fill: '#91a7ff', fontSize: 11 }} />
              <YAxis tick={{ fill: '#91a7ff', fontSize: 10 }} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fill: '#91a7ff', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }} />
              <Line type="monotone" dataKey="tpr" stroke="#4c6ef5" strokeWidth={2} dot={false} name="ROC" />
              <Line type="monotone" dataKey="fpr" stroke="#f03e3e" strokeWidth={1} strokeDasharray="5 5" dot={false} name="Random" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Cross-Validation */}
        <Card title="Cross-Validation Results" subtitle="5-fold CV ROC-AUC">
          <div className="space-y-3">
            {modelNames.map((name) => {
              const m = data.models[name];
              const pct = m.cv_roc_auc_mean * 100;
              return (
                <div key={name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-navy-300">{name.length > 20 ? name.slice(0, 20) + '…' : name}</span>
                    <span className="text-white">{m.cv_roc_auc_mean} ± {m.cv_roc_auc_std}</span>
                  </div>
                  <div className="w-full bg-navy-800 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: MODEL_COLORS[name] || '#4c6ef5' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Feature Importance & SHAP */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Feature Importance" subtitle="Average across tree-based models">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={featureImportance} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
              <XAxis type="number" tick={{ fill: '#91a7ff', fontSize: 10 }} />
              <YAxis dataKey="feature" type="category" tick={{ fill: '#91a7ff', fontSize: 9 }} width={140} />
              <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }}
                formatter={(v: number) => v.toFixed(4)} />
              <Bar dataKey="importance" fill="#4c6ef5" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="SHAP Feature Importance" subtitle="Mean absolute SHAP values (Explainable AI)">
          {shapData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={shapData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2d4a6f" />
                <XAxis type="number" tick={{ fill: '#91a7ff', fontSize: 10 }} />
                <YAxis dataKey="feature" type="category" tick={{ fill: '#91a7ff', fontSize: 9 }} width={140} />
                <Tooltip contentStyle={{ backgroundColor: '#1e3a5f', border: 'none', borderRadius: 8, color: '#fff' }}
                  formatter={(v: number) => v.toFixed(4)} />
                <Bar dataKey="mean_shap_value" fill="#be4bdb" radius={[0, 4, 4, 0]} name="SHAP Value" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-16 text-navy-400">
              <p>SHAP values not available.</p>
              <p className="text-xs mt-1">Install the shap package and retrain.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
