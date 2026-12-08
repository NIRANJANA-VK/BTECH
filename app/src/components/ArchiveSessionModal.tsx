import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ArchivedSession,
  InstitutionWorkspace,
  StudentRecord,
} from '../types/admission';
import { exportToExcelWorkbook } from '../utils/exportUtils';

interface ArchiveSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  institution: InstitutionWorkspace;
  currentStudents: StudentRecord[];
  archives: ArchivedSession[];
  activeArchiveViewId: string | null;
  onArchiveAndStartNewSession: (
    archiveLabel: string,
    nextSessionYear: string,
    notes: string,
    autoDownloadBackup: boolean
  ) => void;
  onSelectArchiveToView: (archiveId: string | null) => void;
  onRestoreDemoSampleData: () => void;
}

export const ArchiveSessionModal: React.FC<ArchiveSessionModalProps> = ({
  isOpen,
  onClose,
  institution,
  currentStudents,
  archives,
  activeArchiveViewId,
  onArchiveAndStartNewSession,
  onSelectArchiveToView,
  onRestoreDemoSampleData,
}) => {
  const [archiveLabel, setArchiveLabel] = useState(institution.activeSessionYear);
  const [nextSessionYear, setNextSessionYear] = useState('2027-28');
  const [notes, setNotes] = useState(
    `Final B.Tech Admission & Academic Analytics Snapshot (${institution.activeSessionYear})`
  );
  const [autoDownloadBackup, setAutoDownloadBackup] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleExecuteArchive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmReset) return;
    onArchiveAndStartNewSession(
      archiveLabel.trim() || institution.activeSessionYear,
      nextSessionYear.trim() || '2027-28',
      notes.trim(),
      autoDownloadBackup
    );
    setConfirmReset(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <Archive className="h-5 w-5 text-[#1E3A8A]" />
            <div>
              <h2 id="archive-modal-title" className="font-display text-base font-semibold text-slate-900">
                Export, Archive & Start New Admission Session
              </h2>
              <p className="text-xs text-slate-500">
                {institution.collegeName} · Active Cycle: {institution.activeSessionYear} ({currentStudents.length} active records)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Archive Modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6">
          {/* Form to Archive Current Dataset & Start Fresh Cycle */}
          <form
            onSubmit={handleExecuteArchive}
            className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                1. Archive Current Cycle & Initialize Clean Workspace
              </h3>
              <span className="font-mono text-xs text-slate-500">
                {currentStudents.length} records to archive
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Current Batch Label to Archive *
                </label>
                <input
                  type="text"
                  required
                  value={archiveLabel}
                  onChange={(e) => setArchiveLabel(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  New Fresh Academic Session Label *
                </label>
                <input
                  type="text"
                  required
                  value={nextSessionYear}
                  onChange={(e) => setNextSessionYear(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Archive Snapshot Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
              />
            </div>

            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={autoDownloadBackup}
                  onChange={(e) => setAutoDownloadBackup(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1E3A8A]"
                />
                <span>
                  Automatically export full 14-sheet Excel (`.xlsx`) backup workbook before resetting workspace
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-900">
                <input
                  type="checkbox"
                  checked={confirmReset}
                  onChange={(e) => setConfirmReset(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1E3A8A]"
                />
                <span>
                  I confirm archiving the {archiveLabel} dataset into read-only history and starting a clean workspace for {nextSessionYear}
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => {
                  onRestoreDemoSampleData();
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Demo Sample Dataset (54 Students)</span>
              </button>

              <button
                type="submit"
                disabled={!confirmReset}
                className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-40"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Archive Batch & Start Fresh Session</span>
              </button>
            </div>
          </form>

          {/* Read-Only Archived Sessions History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                2. Archived Academic Sessions (Read-Only History)
              </h3>
              {activeArchiveViewId && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectArchiveToView(null);
                    onClose();
                  }}
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                >
                  Return to Live Active Workspace
                </button>
              )}
            </div>

            {archives.length === 0 ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No archived sessions recorded yet for {institution.collegeName}.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
                {archives.map((arch) => {
                  const isViewing = activeArchiveViewId === arch.id;
                  return (
                    <div
                      key={arch.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-slate-50"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            Batch {arch.sessionYear}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono text-xs text-[#1E3A8A]">
                            {arch.students.length} Student Records
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-xs text-slate-500">
                            Archived {new Date(arch.archivedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{arch.notes}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            exportToExcelWorkbook(
                              institution,
                              arch.students,
                              'DASHBOARD',
                              `${institution.collegeCode}_Archive_${arch.sessionYear}`
                            )
                          }
                          className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                          <span>Download .xlsx</span>
                        </button>

                        {isViewing ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectArchiveToView(null);
                              onClose();
                            }}
                            className="flex items-center gap-1 rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Viewing (Click to Exit)</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectArchiveToView(arch.id);
                              onClose();
                            }}
                            className="flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View Read-Only</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
