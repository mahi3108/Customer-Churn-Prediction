'use client';

import Card from '@/components/ui/Card';
import { BookOpen, Code, Database, Cpu, Users, GraduationCap, Github } from 'lucide-react';

export default function AboutPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">About This Project</h2>
        <p className="text-navy-400 text-sm mt-1">Customer Churn Prediction Using Ensemble Learning</p>
      </div>

      {/* Project Overview */}
      <Card title="Project Overview" className="mb-6">
        <div className="space-y-4 text-sm text-navy-200">
          <p>
            This project implements a <strong className="text-white">Customer Churn Prediction System</strong> using
            ensemble learning techniques. It analyzes customer data to predict which customers are likely to
            discontinue their service, enabling proactive retention strategies.
          </p>
          <p>
            The system uses multiple machine learning algorithms and combines them using ensemble methods
            to achieve robust predictions. It provides explainable AI features that help understand the
            factors contributing to customer churn.
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Problem Statement */}
        <Card title="Problem Statement">
          <div className="space-y-3 text-sm text-navy-200">
            <p>
              Customer churn (also known as customer attrition) refers to customers who stop using a
              company&apos;s products or services. Identifying at-risk customers early allows businesses
              to take proactive measures to retain them.
            </p>
            <p>
              <strong className="text-white">Goal:</strong> Given customer demographics, subscription details,
              and service usage patterns, develop a prediction system that identifies customers likely to churn
              and explains the important factors behind these predictions.
            </p>
            <p className="text-xs text-navy-400 italic">
              Note: The IBM Telco Customer Churn dataset does not include customer complaint logs or
              interaction records. All features used are those available in the dataset.
            </p>
          </div>
        </Card>

        {/* Dataset */}
        <Card title="Dataset Information">
          <div className="space-y-3 text-sm text-navy-200">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-white">IBM Telco Customer Churn Dataset</p>
                <p className="text-xs text-navy-400 mt-1">
                  Source: IBM Sample Data Sets on GitHub
                </p>
                <p className="text-xs text-navy-400">Records: 7,043 customers</p>
                <p className="text-xs text-navy-400">Features: 21 columns</p>
              </div>
            </div>
            <div>
              <p className="font-medium text-white mb-1">Key Features:</p>
              <ul className="text-xs text-navy-300 space-y-1 list-disc list-inside">
                <li>Demographics: Gender, Senior Citizen, Partner, Dependents</li>
                <li>Account: Tenure, Contract, Payment Method, Charges</li>
                <li>Services: Phone, Internet, Security, Backup, Support, Streaming</li>
                <li>Target: Churn (Yes/No)</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>

      {/* ML Algorithms */}
      <Card title="Machine Learning Algorithms" className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              name: 'Logistic Regression',
              type: 'Baseline',
              desc: 'A linear model for binary classification that estimates the probability of churn using a logistic function. Serves as a simple, interpretable baseline.',
            },
            {
              name: 'Decision Tree',
              type: 'Tree-based',
              desc: 'Builds a tree-like structure of decisions based on feature values. Easy to interpret but can overfit without proper tuning.',
            },
            {
              name: 'Random Forest',
              type: 'Ensemble (Bagging)',
              desc: 'Combines multiple decision trees trained on random subsets of data. Reduces overfitting through averaging and provides feature importance.',
            },
            {
              name: 'Gradient Boosting',
              type: 'Ensemble (Boosting)',
              desc: 'Builds trees sequentially, each correcting the errors of the previous one. Often achieves high accuracy but requires careful tuning.',
            },
            {
              name: 'Extra Trees',
              type: 'Ensemble (Bagging)',
              desc: 'Similar to Random Forest but uses random thresholds for splitting, adding more randomization. Can be faster and sometimes more accurate.',
            },
            {
              name: 'Voting Classifier',
              type: 'Ensemble (Voting)',
              desc: 'Combines predictions from multiple models using soft voting (probability averaging). Leverages the strengths of diverse algorithms.',
            },
          ].map((algo) => (
            <div key={algo.name} className="bg-navy-800/50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Cpu className="w-4 h-4 text-blue-400" />
                <h4 className="text-sm font-medium text-white">{algo.name}</h4>
              </div>
              <span className="text-xs px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded">{algo.type}</span>
              <p className="text-xs text-navy-300 mt-2">{algo.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Technology Stack */}
      <Card title="Technology Stack" className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Frontend</h4>
            <ul className="space-y-2">
              {['Next.js (React Framework)', 'TypeScript', 'Tailwind CSS', 'Recharts (Data Visualization)', 'Lucide React (Icons)'].map((t) => (
                <li key={t} className="flex items-center gap-2 text-sm text-navy-200">
                  <Code className="w-3.5 h-3.5 text-blue-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Backend & ML</h4>
            <ul className="space-y-2">
              {['Python 3', 'FastAPI (REST API)', 'Scikit-learn (ML Models)', 'Pandas & NumPy (Data Processing)', 'SHAP (Explainable AI)', 'Imbalanced-learn (SMOTE)'].map((t) => (
                <li key={t} className="flex items-center gap-2 text-sm text-navy-200">
                  <Code className="w-3.5 h-3.5 text-green-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {/* Explainable AI */}
      <Card title="Explainable AI (XAI)" className="mb-6">
        <div className="space-y-3 text-sm text-navy-200">
          <p>
            This project incorporates explainability to help users understand <em>why</em> the model
            predicts a customer might churn. Two approaches are used:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="bg-navy-800/50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-white mb-2">Feature Importance</h4>
              <p className="text-xs text-navy-300">
                Tree-based models provide built-in feature importance scores that indicate how much
                each feature contributes to the model&apos;s predictions overall. These scores are
                averaged across Random Forest, Gradient Boosting, and Extra Trees models.
              </p>
            </div>
            <div className="bg-navy-800/50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-white mb-2">SHAP Values</h4>
              <p className="text-xs text-navy-300">
                SHAP (SHapley Additive exPlanations) values quantify each feature&apos;s contribution
                to individual predictions. This helps understand not just which features matter globally,
                but how they influence specific customer predictions.
              </p>
            </div>
          </div>
          <p className="text-xs text-navy-400 italic mt-2">
            Important: Correlations identified by the model do not necessarily imply causation.
            The factors identified as important represent statistical associations in the data.
          </p>
        </div>
      </Card>

      {/* Project Info */}
      <Card title="Project Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <p className="text-navy-300"><strong className="text-white">Project Type:</strong> Supervised Learning – Classification</p>
            <p className="text-navy-300"><strong className="text-white">Category:</strong> Ensemble Learning</p>
            <p className="text-navy-300"><strong className="text-white">Academic Level:</strong> B.Tech Final Year</p>
          </div>
          <div className="space-y-2">
            <p className="text-navy-300"><strong className="text-white">Evaluation:</strong> ROC-AUC on held-out test set</p>
            <p className="text-navy-300"><strong className="text-white">Cross-Validation:</strong> 5-fold stratified</p>
            <p className="text-navy-300"><strong className="text-white">Class Balance:</strong> SMOTE oversampling</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
