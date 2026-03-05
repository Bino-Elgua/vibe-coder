import React from 'react';
import { CheckCircle2, AlertCircle, Loader2, Zap, TrendingUp, Zap as ZapIcon } from 'lucide-react';

interface BuildEvent {
  type: string;
  [key: string]: any;
}

interface EnhancedBuildProgressProps {
  events: BuildEvent[];
  isBuilding: boolean;
  budget?: number;
  costUsed?: number;
}

const PHASES = [
  { key: 'planning', label: 'Planning', icon: '📋', color: 'from-blue-500' },
  { key: 'building', label: 'Building', icon: '🏗️', color: 'from-purple-500' },
  { key: 'testing', label: 'Testing', icon: '🧪', color: 'from-green-500' },
  { key: 'refining', label: 'Refining', icon: '✨', color: 'from-pink-500' },
  { key: 'optimization', label: 'Optimization', icon: '⚡', color: 'from-yellow-500' }
];

export function EnhancedBuildProgress({ 
  events, 
  isBuilding, 
  budget = 20,
  costUsed = 0 
}: EnhancedBuildProgressProps) {
  const getPhaseStatus = (): { current: number; completed: number[] } => {
    const completed: number[] = [];
    let current = 0;

    const allEvents = events.map((e) => e.type).join(' ').toLowerCase();

    if (allEvents.includes('planning')) completed.push(0);
    if (allEvents.includes('building') || allEvents.includes('building')) completed.push(1);
    if (allEvents.includes('testing')) completed.push(2);
    if (allEvents.includes('refining') || allEvents.includes('refine')) completed.push(3);
    if (allEvents.includes('optimization')) completed.push(4);

    current = completed.length;

    return { current, completed };
  };

  const getStats = () => {
    const eventTypes = events.map(e => e.type);
    return {
      iterations: events.filter((e) => e.type === 'iteration_completed').length + 
                   events.filter((e) => e.type === 'iteration_started').length,
      errors: events.filter((e) => e.type === 'error' || e.type === 'budget_exceeded').length,
      testsPass: events.some((e) => e.type === 'completion_check' && e.testsPass),
      costPercent: (costUsed / budget) * 100
    };
  };

  const { current, completed } = getPhaseStatus();
  const stats = getStats();
  const costPercent = Math.min(stats.costPercent, 100);
  const budgetStatus = costPercent >= 80 ? 'warning' : costPercent >= 100 ? 'exceeded' : 'ok';

  return (
    <div className="bg-black/30 border border-purple-700/30 rounded-lg p-6 space-y-6">
      {/* Status */}
      <div>
        <h2 className="text-sm font-semibold text-purple-300 mb-4 flex items-center gap-2">
          {isBuilding ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Building in progress
            </>
          ) : (
            <>
              <CheckCircle2 size={16} className="text-green-400" />
              Ready
            </>
          )}
        </h2>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-2 text-xs mb-4">
          <div className="bg-purple-900/30 rounded px-2 py-1.5">
            <p className="text-purple-400/60 text-xs">Iterations</p>
            <p className="text-white font-bold text-sm">{stats.iterations}</p>
          </div>
          <div className="bg-red-900/30 rounded px-2 py-1.5">
            <p className="text-red-400/60 text-xs">Errors</p>
            <p className="text-white font-bold text-sm">{stats.errors}</p>
          </div>
          <div className="bg-green-900/30 rounded px-2 py-1.5">
            <p className="text-green-400/60 text-xs">Tests</p>
            <p className={`font-bold text-sm ${stats.testsPass ? 'text-green-400' : 'text-white'}`}>
              {stats.testsPass ? '✓' : '—'}
            </p>
          </div>
          <div className={`rounded px-2 py-1.5 ${budgetStatus === 'exceeded' ? 'bg-red-900/30' : budgetStatus === 'warning' ? 'bg-yellow-900/30' : 'bg-green-900/30'}`}>
            <p className={`text-xs ${budgetStatus === 'exceeded' ? 'text-red-400/60' : budgetStatus === 'warning' ? 'text-yellow-400/60' : 'text-green-400/60'}`}>Budget</p>
            <p className={`font-bold text-sm ${budgetStatus === 'exceeded' ? 'text-red-400' : budgetStatus === 'warning' ? 'text-yellow-400' : 'text-green-400'}`}>
              {costPercent.toFixed(0)}%
            </p>
          </div>
        </div>

        {/* Cost Bar */}
        <div className="space-y-1 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-xs text-purple-400/60">Cost: ${costUsed.toFixed(2)} / ${budget.toFixed(2)}</span>
            <span className={`text-xs font-bold ${budgetStatus === 'exceeded' ? 'text-red-400' : budgetStatus === 'warning' ? 'text-yellow-400' : 'text-green-400'}`}>
              {budgetStatus === 'exceeded' ? '❌ EXCEEDED' : budgetStatus === 'warning' ? '⚠️  WARNING' : '✅ OK'}
            </span>
          </div>
          <div className="w-full bg-black/50 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                budgetStatus === 'exceeded' ? 'bg-red-500' : 
                budgetStatus === 'warning' ? 'bg-yellow-500' : 
                'bg-gradient-to-r from-green-500 to-blue-500'
              }`}
              style={{ width: `${costPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Phase Progress */}
      <div>
        <h3 className="text-xs font-semibold text-purple-400 mb-3 uppercase tracking-wider">
          Phases
        </h3>
        <div className="space-y-2">
          {PHASES.map((phase, i) => {
            const isCompleted = completed.includes(i);
            const isCurrent = i === current && isBuilding;

            return (
              <div
                key={phase.key}
                className={`flex items-center gap-3 p-2 rounded transition-all ${
                  isCompleted
                    ? 'bg-green-900/20'
                    : isCurrent
                    ? 'bg-blue-900/20'
                    : 'bg-transparent'
                }`}
              >
                <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                  {isCompleted ? (
                    <CheckCircle2 size={16} className="text-green-400" />
                  ) : isCurrent ? (
                    <Loader2 size={16} className="text-blue-400 animate-spin" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-purple-400/30" />
                  )}
                </div>
                <span
                  className={`text-xs font-medium ${
                    isCompleted || isCurrent ? 'text-white' : 'text-purple-400/60'
                  }`}
                >
                  {phase.label}
                </span>
                <span className="ml-auto text-xs text-purple-400/50">{phase.icon}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs text-purple-400/60">Phase Progress</span>
          <span className="text-xs font-bold text-purple-300">
            {Math.round((current / PHASES.length) * 100)}%
          </span>
        </div>
        <div className="w-full bg-black/50 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all"
            style={{ width: `${(current / PHASES.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Enhanced Info */}
      {stats.costPercent >= 80 && (
        <div className="bg-yellow-900/20 border border-yellow-600/40 rounded p-3">
          <p className="text-xs text-yellow-300 flex items-center gap-2">
            <AlertCircle size={14} />
            {stats.costPercent >= 100 
              ? 'Budget limit reached' 
              : `Budget warning: ${stats.costPercent.toFixed(1)}% used`}
          </p>
        </div>
      )}
    </div>
  );
}
