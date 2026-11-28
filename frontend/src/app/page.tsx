'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import OverviewPage from '@/components/pages/OverviewPage';
import AnalyticsPage from '@/components/pages/AnalyticsPage';
import PredictionPage from '@/components/pages/PredictionPage';
import RiskPage from '@/components/pages/RiskPage';
import ModelPage from '@/components/pages/ModelPage';
import AboutPage from '@/components/pages/AboutPage';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function Home() {
  const [currentPage, setCurrentPage] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate initial load
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'overview': return <OverviewPage />;
      case 'analytics': return <AnalyticsPage />;
      case 'prediction': return <PredictionPage />;
      case 'risk': return <RiskPage />;
      case 'model': return <ModelPage />;
      case 'about': return <AboutPage />;
      default: return <OverviewPage />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-950">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-navy-300 text-lg">Loading ChurnGuard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-navy-950">
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <div className="p-4 md:p-6 lg:p-8">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}
