import React from 'react';
import { CheckCircle2, AlertCircle, Loader2, Zap } from 'lucide-react';

interface BuildEvent {
  type: string;
  [key: string]: any;
}

interface BuildProgressProps {
  events: BuildEvent[];
  isBuilding: boolean;
}

const PHASES = [
  { key: 'planning', label: 'Planning', icon: '📋' },
  { key: 'building', label: 'Building', icon: '🏗️' },
  { key: 'testing', label: 'Testing', icon: '🧪' },
  { key: 'refining', label: 'Refining', icon: '✨' },
  { key: 'complete', label: 'Complete', icon: '🎉' },
];

export function BuildProgress({ events, isBuilding }: BuildProgressProps) {
  const getPhaseStatus = (): { current: number; completed: number[] } => {
    const completed: number[] = [];
    let current = 0;

    const allEvents = events.map((e) => e.type).join(' ').toLowerCase();

    if (allEvents.includes('planning')) completed.push(0);
    if (allEvents.includes('building') || allEvents.includes('implement')) completed.push(1);
    if (allEvents.includes('testing') || allEvents.includes('test')) completed.push(2);
    if (allEvents.includes('refining') || allEvents.includes('refine')) completed.push(3);
    if (allEvents.some((e) => e.type === 'success')) completed.push(4);

    current = completed.length;

    return { current, completed };
  };

  const { current, completed } = getPhaseStatus();
  const stats = {
    iterations: events.filter((e) => e.type === 'iteration_start').length,
    errors: events.filter((e) => e.type === 'error').length,
    testsPass: events.some((e) => 
      e.type === 'completion_check' && e.testsPass
    ),
  };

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

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="bg-purple-900/30 rounded px-2 py-1">
            <p className="text-purple-400/60">Iterations</p>
            <p className="text-white font-bold">{stats.iterations}</p>
          </div>
          <div className="bg-purple-900/30 rounded px-2 py-1">
            <p className="text-purple-400/60">Errors</p>
            <p className="text-white font-bold">{stats.errors}</p>
          </div>
          <div className="bg-purple-900/30 rounded px-2 py-1">
            <p className="text-purple-400/60">Tests</p>
            <p className={stats.testsPass ? 'text-green-400 font-bold' : 'text-white font-bold'}>
              {stats.testsPass ? '✓' : '—'}
            </p>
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
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs text-purple-400/60">Overall Progress</span>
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
    </div>
  );
}
