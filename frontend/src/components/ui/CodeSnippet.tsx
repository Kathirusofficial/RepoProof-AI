import React, { useState } from 'react';
import { Copy, Check, FileCode } from 'lucide-react';

interface CodeSnippetProps {
  code: string;
  filePath?: string;
  lineStart?: number;
  lineEnd?: number;
  language?: string;
  className?: string;
}

export const CodeSnippet: React.FC<CodeSnippetProps> = ({
  code,
  filePath,
  lineStart,
  lineEnd,
  className,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = code.trim().split('\n');
  const startNumber = lineStart || 1;

  return (
    <div
      className={`rounded-lg overflow-hidden border border-surface-border bg-obsidian-900 text-xs font-mono shadow-subtle ${
        className || ''
      }`}
    >
      {filePath && (
        <div className="flex items-center justify-between px-3.5 py-2 bg-surface-base border-b border-surface-border text-slate-400">
          <div className="flex items-center gap-2 truncate">
            <FileCode className="w-3.5 h-3.5 text-proof-cyan shrink-0" />
            <span className="text-slate-300 font-medium truncate">{filePath}</span>
            {lineStart && (
              <span className="text-slate-500 text-[11px]">
                (lines {lineStart}{lineEnd ? `–${lineEnd}` : ''})
              </span>
            )}
          </div>
          <button
            onClick={handleCopy}
            title="Copy snippet"
            className="p-1 hover:text-slate-100 text-slate-400 rounded transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-proof-emerald" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}
      <div className="p-3 overflow-x-auto text-slate-200 leading-relaxed font-mono">
        <table className="border-collapse w-full">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-surface-elevated/40">
                <td className="pr-4 text-right text-slate-600 select-none text-[11px] w-8 align-top">
                  {startNumber + idx}
                </td>
                <td className="whitespace-pre text-slate-200">{line || ' '}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
