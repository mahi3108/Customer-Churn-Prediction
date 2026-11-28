'use client';

import {
  LayoutDashboard,
  BarChart3,
  Brain,
  AlertTriangle,
  Cpu,
  Info,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Customer Analytics', icon: BarChart3 },
  { id: 'prediction', label: 'Churn Prediction', icon: Brain },
  { id: 'risk', label: 'Risk Analysis', icon: AlertTriangle },
  { id: 'model', label: 'Model Performance', icon: Cpu },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function Sidebar({ currentPage, onNavigate, isOpen, onToggle }: SidebarProps) {
  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-navy-900 border-r border-navy-700/50 z-40 transition-all duration-300 flex flex-col ${
        isOpen ? 'w-64' : 'w-16'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-navy-700/50">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Shield className="w-5 h-5 text-white" />
        </div>
        {isOpen && (
          <div className="overflow-hidden">
            <h1 className="text-lg font-bold text-white tracking-tight">ChurnGuard</h1>
            <p className="text-xs text-navy-400">AI Prediction System</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-navy-300 hover:bg-navy-800 hover:text-white border border-transparent'
              }`}
              title={!isOpen ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-blue-400' : 'text-navy-400 group-hover:text-white'}`} />
              {isOpen && <span className="text-sm font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Toggle button */}
      <div className="p-2 border-t border-navy-700/50">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center py-2 rounded-lg text-navy-400 hover:text-white hover:bg-navy-800 transition-colors"
        >
          {isOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
        </button>
      </div>
    </aside>
  );
}
