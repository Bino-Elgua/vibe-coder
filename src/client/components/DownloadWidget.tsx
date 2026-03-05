import React from 'react';
import { Download, CheckCircle2 } from 'lucide-react';

interface DownloadWidgetProps {
  downloadLink: string;
}

export function DownloadWidget({ downloadLink }: DownloadWidgetProps) {
  return (
    <div className="bg-gradient-to-br from-green-900/30 to-emerald-900/20 border border-green-600/40 rounded-lg p-6 space-y-4">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="text-green-400 mt-0.5 flex-shrink-0" size={20} />
        <div>
          <h3 className="font-semibold text-green-300">Build Complete!</h3>
          <p className="text-xs text-green-300/70 mt-1">Your app is ready to download</p>
        </div>
      </div>

      <a
        href={downloadLink}
        download
        className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
      >
        <Download size={18} />
        Download Project
      </a>

      <p className="text-xs text-green-300/60 bg-black/20 rounded p-3">
        The project is zipped and ready. Extract and follow the README to get started.
      </p>
    </div>
  );
}
