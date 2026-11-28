'use client';

import { useState } from 'react';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api, PredictionInput, PredictionResult } from '@/lib/api';
import {
  AlertTriangle, CheckCircle, XCircle, ArrowUp, ArrowDown,
  Lightbulb, Send,
} from 'lucide-react';

const defaultInput: PredictionInput = {
  gender: 'Male',
  SeniorCitizen: 0,
  Partner: 'No',
  Dependents: 'No',
  tenure: 12,
  PhoneService: 'Yes',
  MultipleLines: 'No',
  InternetService: 'Fiber optic',
  OnlineSecurity: 'No',
  OnlineBackup: 'No',
  DeviceProtection: 'No',
  TechSupport: 'No',
  StreamingTV: 'No',
  StreamingMovies: 'No',
  Contract: 'Month-to-month',
  PaperlessBilling: 'Yes',
  PaymentMethod: 'Electronic check',
  MonthlyCharges: 70.35,
  TotalCharges: 844.20,
};

export default function PredictionPage() {
  const [input, setInput] = useState<PredictionInput>(defaultInput);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field: keyof PredictionInput, value: string | number) => {
    setInput((prev) => ({ ...prev, [field]: value }));
  };

  const handlePredict = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.predict(input);
      setResult(res);
    } catch (e: any) {
      setError(e.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const SelectField = ({ label, field, options, tooltip }: { label: string; field: keyof PredictionInput; options: string[]; tooltip?: string }) => (
    <div>
      <label className="block text-sm font-medium text-navy-300 mb-1" title={tooltip}>{label}</label>
      <select
        value={input[field] as string}
        onChange={(e) => handleChange(field, e.target.value)}
        className="w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );

  const NumberField = ({ label, field, min, max, step, tooltip }: { label: string; field: keyof PredictionInput; min?: number; max?: number; step?: number; tooltip?: string }) => (
    <div>
      <label className="block text-sm font-medium text-navy-300 mb-1" title={tooltip}>{label}</label>
      <input
        type="number"
        value={input[field] as number}
        onChange={(e) => handleChange(field, parseFloat(e.target.value) || 0)}
        min={min}
        max={max}
        step={step || 1}
        className="w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      />
    </div>
  );

  const internetDepOptions = input.InternetService === 'No'
    ? ['No internet service']
    : ['Yes', 'No', 'No internet service'];

  const phoneDepOptions = input.PhoneService === 'No'
    ? ['No phone service']
    : ['Yes', 'No', 'No phone service'];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Churn Prediction</h2>
        <p className="text-navy-400 text-sm mt-1">Enter customer details to predict churn probability</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Input Form */}
        <Card title="Customer Details" subtitle="Fill in the customer information">
          <div className="space-y-6">
            {/* Demographics */}
            <div>
              <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Demographics</h4>
              <div className="grid grid-cols-2 gap-4">
                <SelectField label="Gender" field="gender" options={['Male', 'Female']} />
                <SelectField label="Senior Citizen" field="SeniorCitizen" options={['0', '1']}
                  tooltip="0 = No, 1 = Yes" />
                <SelectField label="Partner" field="Partner" options={['Yes', 'No']} />
                <SelectField label="Dependents" field="Dependents" options={['Yes', 'No']} />
              </div>
            </div>

            {/* Account */}
            <div>
              <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Account Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <NumberField label="Tenure (months)" field="tenure" min={0} max={72}
                  tooltip="Number of months the customer has stayed" />
                <SelectField label="Contract" field="Contract" options={['Month-to-month', 'One year', 'Two year']} />
                <NumberField label="Monthly Charges ($)" field="MonthlyCharges" min={0} step={0.01} />
                <NumberField label="Total Charges ($)" field="TotalCharges" min={0} step={0.01} />
                <SelectField label="Paperless Billing" field="PaperlessBilling" options={['Yes', 'No']} />
                <SelectField label="Payment Method" field="PaymentMethod"
                  options={['Electronic check', 'Mailed check', 'Bank transfer (automatic)', 'Credit card (automatic)']} />
              </div>
            </div>

            {/* Services */}
            <div>
              <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Services</h4>
              <div className="grid grid-cols-2 gap-4">
                <SelectField label="Phone Service" field="PhoneService" options={['Yes', 'No']} />
                <SelectField label="Multiple Lines" field="MultipleLines" options={phoneDepOptions} />
                <SelectField label="Internet Service" field="InternetService" options={['DSL', 'Fiber optic', 'No']} />
                <SelectField label="Online Security" field="OnlineSecurity" options={internetDepOptions} />
                <SelectField label="Online Backup" field="OnlineBackup" options={internetDepOptions} />
                <SelectField label="Device Protection" field="DeviceProtection" options={internetDepOptions} />
                <SelectField label="Tech Support" field="TechSupport" options={internetDepOptions} />
                <SelectField label="Streaming TV" field="StreamingTV" options={internetDepOptions} />
                <SelectField label="Streaming Movies" field="StreamingMovies" options={internetDepOptions} />
              </div>
            </div>

            {/* Submit */}
            <button
              onClick={handlePredict}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-navy-700 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <><LoadingSpinner size="sm" /> Predicting...</>
              ) : (
                <><Send className="w-4 h-4" /> Predict Churn</>
              )}
            </button>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm">
                {error}
              </div>
            )}
          </div>
        </Card>

        {/* Results */}
        <div className="space-y-6">
          {result ? (
            <>
              {/* Prediction Result */}
              <Card>
                <div className="text-center py-4">
                  <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
                    result.prediction === 'Likely to Churn'
                      ? 'bg-red-500/20'
                      : 'bg-green-500/20'
                  }`}>
                    {result.prediction === 'Likely to Churn'
                      ? <XCircle className="w-8 h-8 text-red-400" />
                      : <CheckCircle className="w-8 h-8 text-green-400" />
                    }
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{result.prediction}</h3>
                  <div className="flex items-center justify-center gap-6">
                    <div>
                      <p className="text-3xl font-bold text-white">{result.churn_probability}%</p>
                      <p className="text-xs text-navy-400">Churn Probability</p>
                    </div>
                    <div>
                      <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                        result.risk_category === 'High' ? 'bg-red-500/20 text-red-400' :
                        result.risk_category === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-green-500/20 text-green-400'
                      }`}>{result.risk_category} Risk</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Important Factors */}
              <Card title="Important Factors" subtitle="Key factors influencing this prediction">
                <div className="space-y-3">
                  {result.important_factors.map((f, i) => (
                    <div key={i} className="bg-navy-800/50 rounded-lg p-3">
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 p-1 rounded ${
                          f.direction === 'increases' ? 'bg-red-500/20' : 'bg-green-500/20'
                        }`}>
                          {f.direction === 'increases'
                            ? <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                            : <ArrowDown className="w-3.5 h-3.5 text-green-400" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{f.factor}</p>
                          <p className="text-xs text-navy-400 mt-0.5">{f.explanation}</p>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs ${
                            f.impact === 'high' ? 'bg-red-500/10 text-red-400' :
                            f.impact === 'medium' ? 'bg-amber-500/10 text-amber-400' :
                            'bg-blue-500/10 text-blue-400'
                          }`}>{f.impact} impact</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Recommendations */}
              <Card title="Retention Recommendations" subtitle="Suggested actions to reduce churn risk">
                <div className="space-y-3">
                  {result.recommendations.map((r, i) => (
                    <div key={i} className="bg-navy-800/50 rounded-lg p-3 flex items-start gap-3">
                      <Lightbulb className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        r.priority === 'high' ? 'text-amber-400' :
                        r.priority === 'medium' ? 'text-blue-400' : 'text-navy-400'
                      }`} />
                      <div>
                        <p className="text-sm font-medium text-white">{r.action}</p>
                        <p className="text-xs text-navy-400 mt-0.5">{r.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          ) : (
            <Card>
              <div className="text-center py-16">
                <Brain className="w-12 h-12 text-navy-600 mx-auto mb-4" />
                <p className="text-navy-400">Fill in customer details and click <strong className="text-white">Predict Churn</strong> to see results</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Brain(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
      <path d="M17.599 6.5a3 3 0 0 0 .399-1.375" />
      <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
      <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
      <path d="M19.938 10.5a4 4 0 0 1 .585.396" />
      <path d="M6 18a4 4 0 0 1-1.967-.516" />
      <path d="M19.967 17.484A4 4 0 0 1 18 18" />
    </svg>
  );
}
