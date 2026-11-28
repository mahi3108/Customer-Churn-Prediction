import { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'purple';
}

const colorMap = {
  blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30',
  green: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30',
  red: 'from-red-500/20 to-red-600/10 border-red-500/30',
  yellow: 'from-amber-500/20 to-amber-600/10 border-amber-500/30',
  purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
};

const iconColorMap = {
  blue: 'text-blue-400',
  green: 'text-emerald-400',
  red: 'text-red-400',
  yellow: 'text-amber-400',
  purple: 'text-purple-400',
};

export default function StatCard({ title, value, subtitle, icon, color = 'blue' }: StatCardProps) {
  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-xl p-5 card-glow`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-navy-300 font-medium">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {subtitle && <p className="text-xs text-navy-400 mt-1">{subtitle}</p>}
        </div>
        {icon && (
          <div className={`p-2 rounded-lg bg-navy-800/50 ${iconColorMap[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
