import React, { useState, useRef, useEffect } from 'react';
import { PromptInput } from './components/PromptInput';
import { BuildProgress } from './components/BuildProgress';
import { EnhancedBuildProgress } from './components/EnhancedBuildProgress';
import { EventLog } from './components/EventLog';
import { DownloadWidget } from './components/DownloadWidget';

interface BuildEvent {
  type: string;
  message?: string;
  content?: string;
  iteration?: number;
  buildId?: string;
  [key: string]: any;
}

export default function App() {
  const [isBuilding, setIsBuilding] = useState(false);
  const [events, setEvents] = useState<BuildEvent[]>([]);
  const [buildId, setBuildId] = useState<string | null>(null);
  const [downloadLink, setDownloadLink] = useState<string | null>(null);
  const [costUsed, setCostUsed] = useState(0);
  const [budgetLimit, setBudgetLimit] = useState(20);
  const eventLogRef = useRef<HTMLDivElement>(null);

  const handleBuild = async (prompt: string) => {
    setIsBuilding(true);
    setEvents([]);
    setDownloadLink(null);
    setCostUsed(0);

    try {
      const response = await fetch('/api/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, budgetLimit }),
      });

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') {
              setIsBuilding(false);
              break;
            }

            try {
              const event = JSON.parse(dataStr);
              setEvents((prev) => [...prev, event]);

              if (event.buildId) setBuildId(event.buildId);
              if (event.download) setDownloadLink(event.download);
              if (event.metrics?.totalCost) setCostUsed(event.metrics.totalCost);
              if (event.type === 'cost_update' && event.metrics?.totalCost) {
                setCostUsed(event.metrics.totalCost);
              }

              // Auto-scroll to latest event
              setTimeout(() => {
                if (eventLogRef.current) {
                  eventLogRef.current.scrollTop = eventLogRef.current.scrollHeight;
                }
              }, 0);
            } catch {
              // Skip parse errors
            }
          }
        }
      }
    } catch (error) {
      setEvents((prev) => [
        ...prev,
        { type: 'error', message: `Error: ${error instanceof Error ? error.message : 'Unknown'}` },
      ]);
      setIsBuilding(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-purple-700/30 bg-black/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Vibe Coder
              </h1>
              <p className="text-purple-300/60 mt-1">AI-powered app generation with Amp</p>
            </div>
            {buildId && (
              <div className="text-right">
                <p className="text-sm text-purple-300/60">Build ID</p>
                <p className="text-xs font-mono text-purple-400">{buildId.slice(0, 20)}...</p>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Input & Progress */}
          <div className="lg:col-span-1 space-y-6">
            <PromptInput onSubmit={handleBuild} isLoading={isBuilding} />
            {buildId && (
              <>
                <EnhancedBuildProgress 
                  events={events} 
                  isBuilding={isBuilding}
                  budget={budgetLimit}
                  costUsed={costUsed}
                />
                <div className="bg-black/30 border border-purple-700/30 rounded-lg p-4">
                  <label className="block text-sm text-purple-300 mb-2">Budget Limit ($)</label>
                  <input
                    type="number"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(Math.max(1, parseFloat(e.target.value) || 0))}
                    disabled={isBuilding}
                    className="w-full bg-black/50 border border-purple-700/30 rounded px-3 py-2 text-white disabled:opacity-50"
                    min="1"
                    step="1"
                  />
                </div>
              </>
            )}
            {downloadLink && <DownloadWidget downloadLink={downloadLink} />}
          </div>

          {/* Right: Event Log */}
          <div className="lg:col-span-2">
            <div
              ref={eventLogRef}
              className="h-[600px] bg-black/30 border border-purple-700/30 rounded-lg p-6 overflow-y-auto font-mono text-sm space-y-2"
            >
              {events.length === 0 ? (
                <p className="text-purple-400/50">Events will appear here...</p>
              ) : (
                <EventLog events={events} />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
