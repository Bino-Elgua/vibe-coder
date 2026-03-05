import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';

interface PromptInputProps {
  onSubmit: (prompt: string) => void;
  isLoading: boolean;
}

const EXAMPLE_PROMPTS = [
  'Build a React todo app with localStorage persistence',
  'Create a Python FastAPI REST API for a todo service',
  'Build a Next.js blog with markdown support',
  'Create a Vue.js dashboard with real-time charts',
  'Build a Node.js CLI tool for file processing',
];

export function PromptInput({ onSubmit, isLoading }: PromptInputProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && !isLoading) {
      onSubmit(prompt);
      setPrompt('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Prompt Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block">
          <span className="text-sm font-medium text-purple-300 mb-2 block">
            Describe your app idea
          </span>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Build a React app that..."
            disabled={isLoading}
            rows={4}
            className="w-full bg-black/50 border border-purple-700/30 rounded-lg px-4 py-3 text-white placeholder-purple-400/30 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20 disabled:opacity-50 resize-none"
          />
        </label>

        <button
          type="submit"
          disabled={isLoading || !prompt.trim()}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
        >
          <Send size={18} />
          {isLoading ? 'Building...' : 'Build Now'}
        </button>
      </form>

      {/* Examples */}
      <div className="space-y-2">
        <p className="text-xs text-purple-400/60 uppercase tracking-wider">Quick examples</p>
        <div className="space-y-1">
          {EXAMPLE_PROMPTS.map((example, i) => (
            <button
              key={i}
              onClick={() => setPrompt(example)}
              disabled={isLoading}
              className="w-full text-left text-xs bg-black/50 border border-purple-700/20 hover:border-purple-600/50 rounded px-3 py-2 text-purple-300 hover:text-purple-100 transition-all disabled:opacity-50"
            >
              <span className="flex items-start gap-2">
                <Sparkles size={12} className="mt-0.5 flex-shrink-0" />
                <span className="line-clamp-2">{example}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
