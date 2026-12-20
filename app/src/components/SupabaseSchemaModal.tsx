import React, { useState } from 'react';
import { Check, Copy, Database, Download, X } from 'lucide-react';
import { SUPABASE_POSTGRES_SCHEMA_SQL } from '../data/supabaseSchema';

interface SupabaseSchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseSchemaModal: React.FC<SupabaseSchemaModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPABASE_POSTGRES_SCHEMA_SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSql = () => {
    const blob = new Blob([SUPABASE_POSTGRES_SCHEMA_SQL], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'acadmetrix_supabase_multi_institution_schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="supabase-schema-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-[#1E3A8A]" />
            <div>
              <h2 id="supabase-schema-title" className="font-display text-base font-semibold text-slate-900">
                Supabase PostgreSQL Schema, RLS Policies & Realtime Configuration
              </h2>
              <p className="text-xs text-slate-500">
                Connected live to Supabase PostgreSQL ({import.meta.env.VITE_SUPABASE_URL}) with RLS, pgcrypto RPCs &amp; Realtime
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied SQL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy SQL Schema</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadSql}
              className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .sql</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Supabase Schema Modal"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6">
          <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
            <strong>Live Supabase Connection Active:</strong> This workspace is provisioned and
            connected to your Supabase PostgreSQL project (<code className="font-mono">myproject</code>
            ), using Row-Level Security, <code className="font-mono">pgcrypto</code> bcrypt portal
            credential RPCs, and <code className="font-mono">supabase_realtime</code> sync. Reference
            SQL structure:
          </div>

          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            <code>{SUPABASE_POSTGRES_SCHEMA_SQL}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
