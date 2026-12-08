import React, { useState } from 'react';
import { Download, Search, Users, X } from 'lucide-react';
import { StudentRecord } from '../types/admission';
import * as XLSX from 'xlsx';

interface DrillDownModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  students: StudentRecord[];
}

export const DrillDownModal: React.FC<DrillDownModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  students,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const filtered = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.board.toLowerCase().includes(q) ||
      s.remarks.toLowerCase().includes(q)
    );
  });

  const handleExportDrilldownExcel = () => {
    const wb = XLSX.utils.book_new();
    const rows = filtered.map((s, idx) => ({
      'Sl. No': idx + 1,
      Branch: s.department,
      'List Status': s.listType,
      'Name of Student': s.name,
      'Phone Number': s.phone,
      'WhatsApp No': s.whatsappNo || 'Vacant',
      Category: s.category,
      Board: s.board || 'Vacant',
      'Physics Marks': s.physicsMarks ?? 'Vacant',
      'Chemistry Marks': s.chemistryMarks ?? 'Vacant',
      'Maths Marks': s.mathsMarks ?? 'Vacant',
      'PCM Total Marks': s.totalMarks ?? 'Vacant',
      'Plus Two (%)': s.plusTwoPercent ?? 'Vacant',
      'KEAM Score': s.keamScore ?? 'Vacant',
      'KEAM Rank': s.keamRank ?? 'Vacant',
      Remarks: s.remarks || 'Vacant',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Filtered_Students');
    XLSX.writeFile(wb, `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drilldown-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-[#1E3A8A]" />
            <div>
              <h2 id="drilldown-modal-title" className="font-display text-base font-semibold text-slate-900">
                {title}
              </h2>
              <p className="text-xs text-slate-500">
                {subtitle} · Showing {filtered.length} of {students.length} student records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by name, phone, board..."
                aria-label="Filter drill-down students"
                className="w-56 rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={handleExportDrilldownExcel}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Sheet (.xlsx)
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Drill-Down Modal"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-auto p-6">
          {filtered.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">No matching student records found.</p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing the search query or adding students in the ADMISSION portal.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-3 py-2.5 font-semibold">Sl. No</th>
                    <th className="px-3 py-2.5 font-semibold">Branch</th>
                    <th className="px-3 py-2.5 font-semibold">Name of Student</th>
                    <th className="px-3 py-2.5 font-semibold">Phone / WhatsApp</th>
                    <th className="px-3 py-2.5 font-semibold">Category · Status</th>
                    <th className="px-3 py-2.5 font-semibold">Board</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Phy</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Chem</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Maths</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Total (/300)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Plus Two (%)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">KEAM Score</th>
                    <th className="px-3 py-2.5 text-right font-semibold">KEAM Rank</th>
                    <th className="px-3 py-2.5 font-semibold">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filtered.map((stu, idx) => (
                    <tr key={stu.id} className="hover:bg-slate-50/90">
                      <td className="px-3 py-2 font-mono text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                        {stu.department}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">{stu.name}</td>
                      <td className="px-3 py-2 font-mono text-slate-600">
                        <div>{stu.phone}</div>
                        <div className="text-[11px] text-slate-400">
                          WA: {stu.whatsappNo || 'Vacant'}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        <span className="font-medium text-slate-900">{stu.category}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span
                          className={
                            stu.listType === 'WL'
                              ? 'font-mono font-semibold text-amber-700'
                              : 'font-mono text-emerald-700'
                          }
                        >
                          {stu.listType === 'WL' ? 'WL' : 'Regular'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{stu.board || 'Vacant'}</td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700">
                        {stu.physicsMarks !== null ? stu.physicsMarks : 'Vacant'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700">
                        {stu.chemistryMarks !== null ? stu.chemistryMarks : 'Vacant'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700">
                        {stu.mathsMarks !== null ? stu.mathsMarks : 'Vacant'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900">
                        {stu.totalMarks !== null ? stu.totalMarks : 'Vacant'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-[#1E3A8A]">
                        {stu.plusTwoPercent !== null ? `${stu.plusTwoPercent.toFixed(1)}%` : 'Vacant'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700">
                        {stu.keamScore !== null ? stu.keamScore : 'Vacant'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900">
                        {stu.keamRank !== null ? `#${stu.keamRank}` : 'Vacant'}
                      </td>
                      <td className="max-w-xs truncate px-3 py-2 text-slate-500" title={stu.remarks}>
                        {stu.remarks || 'Vacant'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
