import React, { useState } from 'react';
import { Building2, Check, KeyRound, Plus, ShieldCheck, X } from 'lucide-react';
import {
  ALL_PORTALS,
  InstitutionWorkspace,
  PortalId,
} from '../types/admission';
import type { CreateInstitutionPayload } from '../services/supabaseService';

interface InstitutionSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  institutions: InstitutionWorkspace[];
  activeInstitutionId: string;
  onSelectInstitution: (institutionId: string) => void;
  onCreateInstitution: (payload: CreateInstitutionPayload) => Promise<void>;
}

export const InstitutionSetupModal: React.FC<InstitutionSetupModalProps> = ({
  isOpen,
  onClose,
  institutions,
  activeInstitutionId,
  onSelectInstitution,
  onCreateInstitution,
}) => {
  const [mode, setMode] = useState<'switch' | 'wizard'>('switch');
  const [collegeName, setCollegeName] = useState('');
  const [collegeCode, setCollegeCode] = useState('');
  const [city, setCity] = useState('');
  const [sessionYear, setSessionYear] = useState('2026-27');
  const [masterPassword, setMasterPassword] = useState('Admin@2026');
  const [populateSample, setPopulateSample] = useState(true);
  const [customPortalCreds, setCustomPortalCreds] = useState<
    Record<PortalId, { username: string; password: string }>
  >(() => {
    const map = {} as Record<PortalId, { username: string; password: string }>;
    for (const p of ALL_PORTALS) {
      map[p.id] = {
        username: `${p.id.toLowerCase()}_admin`,
        password: 'Admin@2026',
      };
    }
    return map;
  });
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (!isOpen) return null;

  const handleApplyMasterPassword = (pw: string) => {
    setMasterPassword(pw);
    setCustomPortalCreds((prev) => {
      const next = { ...prev };
      for (const p of ALL_PORTALS) {
        next[p.id] = { ...next[p.id], password: pw };
      }
      return next;
    });
  };

  const handleWizardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collegeName.trim()) {
      setError('Please enter the College / Institution Name.');
      return;
    }
    if (!collegeCode.trim()) {
      setError('Please enter a short Institution Code (e.g., NIT-CAL).');
      return;
    }

    for (const p of ALL_PORTALS) {
      if (!customPortalCreds[p.id].username.trim() || !customPortalCreds[p.id].password.trim()) {
        setError(`Username and password required for ${p.label} portal.`);
        return;
      }
    }

    setError('');
    setIsCreating(true);
    try {
      await onCreateInstitution({
        collegeName: collegeName.trim(),
        collegeCode: collegeCode.trim().toUpperCase(),
        city: city.trim() || 'Kerala, India',
        activeSessionYear: sessionYear.trim() || '2026-27',
        credentials: ALL_PORTALS.map((p) => ({
          portal: p.id,
          username: customPortalCreds[p.id].username.trim(),
          password: customPortalCreds[p.id].password.trim(),
        })),
        populateSampleData: populateSample,
      });
      setCollegeName('');
      setCollegeCode('');
      setCity('');
      setMode('switch');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create institution in Supabase.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="institution-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-[#1E3A8A]" />
            <div>
              <h2 id="institution-modal-title" className="text-base font-semibold text-slate-900">
                Multi-Institution Tenant Manager & Setup Wizard
              </h2>
              <p className="text-xs text-slate-500">
                All student records, analytics, and messages are strictly isolated by{' '}
                <code className="font-mono text-slate-700">institution_id</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Institution Manager"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex border-b border-slate-200 bg-white px-6 pt-3">
          <button
            type="button"
            onClick={() => {
              setMode('switch');
              setError('');
            }}
            className={`border-b-2 px-4 pb-2.5 text-xs font-semibold transition-colors ${
              mode === 'switch'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Switch Active Institution ({institutions.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('wizard');
              setError('');
            }}
            className={`flex items-center gap-1.5 border-b-2 px-4 pb-2.5 text-xs font-semibold transition-colors ${
              mode === 'wizard'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            First-Time Institution Setup Wizard (9 Portals)
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6">
          {mode === 'switch' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                {institutions.map((inst) => {
                  const isActive = inst.id === activeInstitutionId;
                  return (
                    <div
                      key={inst.id}
                      className={`flex items-center justify-between rounded-md border p-4 transition-colors ${
                        isActive
                          ? 'border-[#1E3A8A] bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-semibold text-slate-900">
                            {inst.collegeName}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="font-mono text-xs font-medium text-[#1E3A8A]">
                            {inst.collegeCode}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{inst.city}</span>
                          <span>·</span>
                          <span>Active Batch: {inst.activeSessionYear}</span>
                          <span>·</span>
                          <span className="font-mono">ID: {inst.id}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isActive ? (
                          <span className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white">
                            <Check className="h-3.5 w-3.5" />
                            Active Workspace
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectInstitution(inst.id);
                              onClose();
                            }}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Switch to College
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 p-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-800">
                    Onboarding a New Engineering College?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Initialize a new isolated institution workspace and configure credentials for all 9 admin portals.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('wizard')}
                  className="rounded-md bg-[#1E3A8A] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-900"
                >
                  Launch Setup Wizard
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleWizardSubmit} className="space-y-5">
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    College / Institution Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="e.g., Government Engineering College, Thrissur"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      College Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={collegeCode}
                      onChange={(e) => setCollegeCode(e.target.value)}
                      placeholder="e.g., GEC-TCR"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs uppercase text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Academic Session *
                    </label>
                    <input
                      type="text"
                      required
                      value={sessionYear}
                      onChange={(e) => setSessionYear(e.target.value)}
                      placeholder="2026-27"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Campus Location / City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Thrissur, Kerala"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Quick Default Password for All 9 Portals
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={masterPassword}
                      onChange={(e) => handleApplyMasterPassword(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* 9 Admin Portals Credential Configuration Table */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <KeyRound className="h-3.5 w-3.5 text-[#1E3A8A]" />
                    Configure Default Credentials for All 9 Admin Portals
                  </span>
                  <span className="text-xs text-slate-500">
                    Stored as SHA/bcrypt hash scoped by institution_id
                  </span>
                </div>
                <div className="max-h-56 overflow-y-auto rounded-md border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3 py-2 font-semibold">Portal ID</th>
                        <th className="px-3 py-2 font-semibold">Role Scope</th>
                        <th className="px-3 py-2 font-semibold">Default Username</th>
                        <th className="px-3 py-2 font-semibold">Initial Password</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {ALL_PORTALS.map((portal) => (
                        <tr key={portal.id} className="hover:bg-slate-50/80">
                          <td className="px-3 py-1.5 font-mono font-semibold text-slate-900">
                            {portal.label}
                          </td>
                          <td className="px-3 py-1.5 text-slate-500">{portal.roleDescription}</td>
                          <td className="px-3 py-1.5">
                            <input
                              type="text"
                              aria-label={`${portal.label} Username`}
                              value={customPortalCreds[portal.id].username}
                              onChange={(e) =>
                                setCustomPortalCreds((prev) => ({
                                  ...prev,
                                  [portal.id]: { ...prev[portal.id], username: e.target.value },
                                }))
                              }
                              className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-xs text-slate-800"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="text"
                              aria-label={`${portal.label} Password`}
                              value={customPortalCreds[portal.id].password}
                              onChange={(e) =>
                                setCustomPortalCreds((prev) => ({
                                  ...prev,
                                  [portal.id]: { ...prev[portal.id], password: e.target.value },
                                }))
                              }
                              className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-xs text-slate-800"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={populateSample}
                  onChange={(e) => setPopulateSample(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1E3A8A]"
                />
                <span>
                  Pre-populate realistic B.Tech admission & departmental sample records across all 7 branches (recommended for demonstration)
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setMode('switch')}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900 disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {isCreating ? 'Provisioning in Supabase...' : 'Initialize Institution & 9 Portals'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
