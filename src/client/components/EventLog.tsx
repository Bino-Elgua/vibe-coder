import React from 'react';
import { AlertCircle, CheckCircle2, Zap, MessageSquare } from 'lucide-react';

interface BuildEvent {
  type: string;
  message?: string;
  content?: string;
  [key: string]: any;
}

interface EventLogProps {
  events: BuildEvent[];
}

export function EventLog({ events }: EventLogProps) {
  const renderEvent = (event: BuildEvent, i: number) => {
    const baseClasses = 'text-xs py-1 pl-1 pr-2 rounded';

    switch (event.type) {
      case 'init':
        return (
          <div key={i} className={`${baseClasses} text-blue-400 bg-blue-900/20`}>
            <span className="font-semibold">→ {event.message || 'Build initialized'}</span>
          </div>
        );

      case 'iteration_start':
        return (
          <div key={i} className={`${baseClasses} text-cyan-400 bg-cyan-900/20`}>
            <span className="font-semibold">
              Iteration {event.iteration}: {event.message}
            </span>
          </div>
        );

      case 'amp_event':
        if (event.event?.type === 'text') {
          return (
            <div key={i} className={`${baseClasses} text-purple-300 bg-purple-900/10`}>
              {event.event.content}
            </div>
          );
        }
        return null;

      case 'completion_check':
        return (
          <div key={i} className={`${baseClasses} text-yellow-400 bg-yellow-900/20`}>
            <span className="font-semibold">
              {event.testsPass ? '✓ Tests passing' : '✗ Tests failing'} ({event.score}%)
            </span>
          </div>
        );

      case 'success':
        return (
          <div key={i} className={`${baseClasses} text-green-400 bg-green-900/20`}>
            <span className="font-semibold">✓ {event.message || 'Build successful!'}</span>
          </div>
        );

      case 'error':
        return (
          <div key={i} className={`${baseClasses} text-red-400 bg-red-900/20`}>
            <span className="font-semibold">✗ {event.message || 'Error occurred'}</span>
          </div>
        );

      case 'max_iterations':
        return (
          <div key={i} className={`${baseClasses} text-orange-400 bg-orange-900/20`}>
            <span className="font-semibold">⚠ {event.message}</span>
          </div>
        );

      default:
        return (
          <div key={i} className={`${baseClasses} text-gray-400`}>
            <span className="opacity-50">{JSON.stringify(event).slice(0, 100)}</span>
          </div>
        );
    }
  };

  return (
    <>
      {events.map((event, i) => renderEvent(event, i))}
    </>
  );
}
