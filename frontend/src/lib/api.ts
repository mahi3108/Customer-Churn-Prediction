const API_BASE = '/api';

export interface AnalyticsData {
  overview: {
    total_customers: number;
    churned: number;
    stayed: number;
    churn_rate: number;
  };
  churn_by_gender: Record<string, { Yes: number; No: number }>;
  churn_by_contract: Record<string, { Yes: number; No: number }>;
  churn_by_payment: Record<string, { Yes: number; No: number }>;
  churn_by_internet: Record<string, { Yes: number; No: number }>;
  churn_by_tenure: Record<string, { Yes: number; No: number }>;
  churn_by_charges: Record<string, { Yes: number; No: number }>;
  churn_by_senior: Record<string, { Yes: number; No: number }>;
  service_analytics: Record<string, Record<string, { Yes: number; No: number }>>;
  risk_analysis: RiskAnalysis;
}

export interface RiskAnalysis {
  high_risk_count: number;
  medium_risk_count: number;
  low_risk_count: number;
  top_risk_customers: RiskCustomer[];
}

export interface RiskCustomer {
  customer_id: string;
  churn_probability: number;
  risk_category: string;
  tenure: number;
  monthly_charges: number;
  contract: string;
}

export interface ModelPerformance {
  best_model: string;
  best_model_roc_auc: number;
  selection_criterion: string;
  test_set_size: number;
  train_set_size: number;
  models: Record<string, ModelMetrics>;
  feature_importance: Record<string, FeatureImportance[]>;
  shap_summary: ShapValue[] | null;
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  cv_roc_auc_mean: number;
  cv_roc_auc_std: number;
  training_time_seconds: number;
  confusion_matrix: number[][];
  roc_curve: { fpr: number[]; tpr: number[] };
  classification_report: Record<string, any>;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface ShapValue {
  feature: string;
  mean_shap_value: number;
}

export interface PredictionInput {
  gender: string;
  SeniorCitizen: number;
  Partner: string;
  Dependents: string;
  tenure: number;
  PhoneService: string;
  MultipleLines: string;
  InternetService: string;
  OnlineSecurity: string;
  OnlineBackup: string;
  DeviceProtection: string;
  TechSupport: string;
  StreamingTV: string;
  StreamingMovies: string;
  Contract: string;
  PaperlessBilling: string;
  PaymentMethod: string;
  MonthlyCharges: number;
  TotalCharges: number;
}

export interface PredictionResult {
  prediction: string;
  churn_probability: number;
  risk_category: string;
  important_factors: Factor[];
  recommendations: Recommendation[];
}

export interface Factor {
  factor: string;
  direction: string;
  impact: string;
  explanation: string;
}

export interface Recommendation {
  action: string;
  detail: string;
  priority: string;
}

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `API error: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getHealth: () => fetchAPI<{ status: string; model_loaded: boolean }>('/health'),
  getAnalytics: () => fetchAPI<AnalyticsData>('/analytics'),
  getModelPerformance: () => fetchAPI<ModelPerformance>('/model-performance'),
  getFeatureImportance: () => fetchAPI<{ feature_importance: Record<string, FeatureImportance[]>; shap_summary: ShapValue[] | null }>('/feature-importance'),
  getRiskCustomers: () => fetchAPI<RiskAnalysis>('/risk-customers'),
  predict: (data: PredictionInput) => fetchAPI<PredictionResult>('/predict', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};
