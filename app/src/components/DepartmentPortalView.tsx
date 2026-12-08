import React, { useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Search,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  AdmissionCategory,
  BoardType,
  DEPARTMENTS,
  DepartmentCode,
  InstitutionWorkspace,
  StudentRecord,
} from '../types/admission';
import { computePcmTotal, filterStudentsByBranch } from '../utils/analytics';
import { exportToExcelWorkbook, exportToPdfReport } from '../utils/exportUtils';
import { DepartmentAnalyticsPanel } from './DepartmentAnalyticsPanel';

interface DepartmentPortalViewProps {
  department: DepartmentCode;
  institution: InstitutionWorkspace;
  allStudents: StudentRecord[];
  isReadOnlyArchive?: boolean;
  onUpdateStudentField: (studentId: string, updates: Partial<StudentRecord>) => void;
  onFillSampleAcademicMarksForBranch: (department: DepartmentCode) => void;
  onClearAcademicMarksForBranch: (department: DepartmentCode) => void;
  onDrillDownCategory: (
    category: AdmissionCategory,
    filteredStudents: StudentRecord[],
    label: string
  ) => void;
}

export const DepartmentPortalView: React.FC<DepartmentPortalViewProps> = ({
  department,
  institution,
  allStudents,
  isReadOnlyArchive = false,
  onUpdateStudentField,
  onFillSampleAcademicMarksForBranch,
  onClearAcademicMarksForBranch,
  onDrillDownCategory,
}) => {
  const [listFilter, setListFilter] = useState<'ALL' | 'REGULAR' | 'WL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | AdmissionCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const deptMeta = DEPARTMENTS.find((d) => d.code === department)!;
  const branchStudents = filterStudentsByBranch(allStudents, department);

  const enteredCount = branchStudents.filter(
    (s) =>
      s.totalMarks !== null ||
      s.plusTwoPercent !== null ||
      s.keamRank !== null ||
      s.board !== '' ||
      s.whatsappNo.trim() !== ''
  ).length;
  const vacantCount = branchStudents.length - enteredCount;

  const visibleStudents = branchStudents.filter((s) => {
    if (listFilter !== 'ALL' && s.listType !== listFilter) return false;
    if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      s.whatsappNo.toLowerCase().includes(q) ||
      s.board.toLowerCase().includes(q) ||
      s.remarks.toLowerCase().includes(q)
    );
  });

  const handleMarkChange = (
    student: StudentRecord,
    field: 'physicsMarks' | 'chemistryMarks' | 'mathsMarks',
    rawValue: string
  ) => {
    const trimmed = rawValue.trim();
    const parsedVal =
      trimmed === '' ? null : Math.min(100, Math.max(0, Number(trimmed) || 0));

    const nextPhysics = field === 'physicsMarks' ? parsedVal : student.physicsMarks;
    const nextChemistry = field === 'chemistryMarks' ? parsedVal : student.chemistryMarks;
    const nextMaths = field === 'mathsMarks' ? parsedVal : student.mathsMarks;

    const nextTotal = computePcmTotal(
      nextPhysics,
      nextChemistry,
      nextMaths,
      student.isTotalManualOverride,
      student.totalMarks
    );

    onUpdateStudentField(student.id, {
      [field]: parsedVal,
      totalMarks: nextTotal,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleManualTotalOverride = (student: StudentRecord) => {
    const nextOverride = !student.isTotalManualOverride;
    const nextTotal = computePcmTotal(
      student.physicsMarks,
      student.chemistryMarks,
      student.mathsMarks,
      nextOverride,
      student.totalMarks ?? 0
    );
    onUpdateStudentField(student.id, {
      isTotalManualOverride: nextOverride,
      totalMarks: nextTotal,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNullableNumberChange = (
    studentId: string,
    field: 'plusTwoPercent' | 'keamScore' | 'keamRank',
    rawValue: string,
    maxVal?: number,
    minVal = 0
  ) => {
    const trimmed = rawValue.trim();
    if (trimmed === '') {
      onUpdateStudentField(studentId, {
        [field]: null,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    let num = Number(trimmed);
    if (Number.isNaN(num)) return;
    num = Math.max(minVal, num);
    if (typeof maxVal === 'number') {
      num = Math.min(maxVal, num);
    }
    onUpdateStudentField(studentId, {
      [field]: num,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-8">
      {/* Department Header & Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-[#1E3A8A]">
              {department} ADMIN PORTAL (AUTHENTICATED AS {department.toLowerCase()}_admin)
            </span>
            <span>·</span>
            <span>{deptMeta.name}</span>
            <span>·</span>
            <span>
              Only Sl. No, Name, Phone &amp; NRI/Management auto-filled from ADMISSION
            </span>
          </div>
          <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900">
            {department} Academic Entry Spreadsheet &amp; Performance Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isReadOnlyArchive && (
            <>
              <button
                type="button"
                onClick={() => onFillSampleAcademicMarksForBranch(department)}
                className="flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Demo: Auto-Fill {department} Marks</span>
              </button>
              {enteredCount > 0 && (
                <button
                  type="button"
                  onClick={() => onClearAcademicMarksForBranch(department)}
                  className="flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear to Vacant</span>
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => exportToExcelWorkbook(institution, allStudents, department)}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            <span>Export {department} Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => exportToPdfReport(institution, allStudents, department)}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-[#1E3A8A]" />
            <span>Export {department} PDF Report</span>
          </button>
        </div>
      </div>

      {/* SECTION A: Department Spreadsheet Table */}
      <div className="rounded-lg border border-slate-200 bg-white">
        {/* Table Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Regular vs WL Segmented Filter */}
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setListFilter('ALL')}
                className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  listFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({branchStudents.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('REGULAR')}
                className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  listFilter === 'REGULAR'
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Regular ({branchStudents.filter((s) => s.listType === 'REGULAR').length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('WL')}
                className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  listFilter === 'WL'
                    ? 'bg-white text-amber-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {department} WL ({branchStudents.filter((s) => s.listType === 'WL').length})
              </button>
            </div>

            {/* Category Filter */}
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-1">
              {(['ALL', 'Merit', 'Management', 'NRI'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat === 'ALL' ? 'All Quotas' : cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                Academic Data Entered: <strong className="font-mono">{enteredCount}</strong> · Vacant:{' '}
                <strong className="font-mono text-amber-700">{vacantCount}</strong>
              </span>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${department} roster...`}
              aria-label={`Search ${department} department spreadsheet`}
              className="w-60 rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
          </div>
        </div>

        {/* Column Group Legend Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/70 px-4 py-1.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">
              Auto-Filled from ADMISSION (Read-Only):
            </span>
            <span>Sl. No · Name of Student · Phone Number · NRI / Management / Merit + Regular/WL</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1E3A8A]">
              Vacant Until Entered by {department} Admin:
            </span>
            <span>
              WhatsApp No · Board · Physics · Chemistry · Maths · Total Marks (Sum of Phy+Chem+Maths) · Plus Two (%) · KEAM Score · KEAM Rank · Remarks
            </span>
          </div>
        </div>

        {/* Spreadsheet Data Grid */}
        <div className="overflow-x-auto">
          <table className="min-w-[1420px] w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                {/* Auto-Synced Columns */}
                <th className="w-11 border-r border-slate-200 bg-slate-100/70 px-2.5 py-2.5 font-semibold">
                  Sl.
                </th>
                <th className="min-w-[175px] border-r border-slate-200 bg-slate-100/70 px-3 py-2.5 font-semibold">
                  Name of Student
                </th>
                <th className="min-w-[130px] border-r border-slate-200 bg-slate-100/70 px-3 py-2.5 font-semibold">
                  Phone Number
                </th>
                <th className="min-w-[140px] border-r border-slate-300 bg-slate-100/70 px-3 py-2.5 font-semibold">
                  NRI / Management
                </th>

                {/* Department-Editable Columns (Vacant until entered by department admin) */}
                <th className="min-w-[140px] border-r border-slate-200 px-3 py-2.5 font-semibold text-slate-800">
                  WhatsApp No
                </th>
                <th className="min-w-[110px] border-r border-slate-200 px-2.5 py-2.5 font-semibold text-slate-800">
                  Board
                </th>
                <th className="min-w-[74px] border-r border-slate-200 px-2 py-2.5 text-right font-semibold text-slate-800">
                  Physics
                </th>
                <th className="min-w-[78px] border-r border-slate-200 px-2 py-2.5 text-right font-semibold text-slate-800">
                  Chemistry
                </th>
                <th className="min-w-[74px] border-r border-slate-200 px-2 py-2.5 text-right font-semibold text-slate-800">
                  Maths
                </th>
                <th className="min-w-[105px] border-r border-slate-200 bg-blue-50/40 px-2 py-2.5 text-right font-semibold text-[#1E3A8A]">
                  Total Marks
                </th>
                <th className="min-w-[92px] border-r border-slate-200 px-2 py-2.5 text-right font-semibold text-slate-800">
                  Plus Two (%)
                </th>
                <th className="min-w-[88px] border-r border-slate-200 px-2 py-2.5 text-right font-semibold text-slate-800">
                  KEAM Score
                </th>
                <th className="min-w-[88px] border-r border-slate-200 px-2 py-2.5 text-right font-semibold text-slate-800">
                  KEAM Rank
                </th>
                <th className="min-w-[200px] px-3 py-2.5 font-semibold text-slate-800">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {visibleStudents.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-4 py-10 text-center text-slate-500">
                    No student records match the current filter in {department}. Add students in the
                    ADMISSION portal under <strong className="font-mono">{department}</strong> or{' '}
                    <strong className="font-mono">{department} WL</strong> to auto-sync them here.
                  </td>
                </tr>
              ) : (
                visibleStudents.map((stu, idx) => (
                  <tr key={stu.id} className="hover:bg-blue-50/20">
                    {/* Auto-Synced: Sl. No */}
                    <td className="border-r border-slate-200 bg-slate-50/60 px-2.5 py-2 font-mono text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>

                    {/* Auto-Synced: Name of Student */}
                    <td className="border-r border-slate-200 bg-slate-50/60 px-3 py-2 font-medium text-slate-900">
                      {stu.name}
                    </td>

                    {/* Auto-Synced: Phone Number */}
                    <td className="border-r border-slate-200 bg-slate-50/60 px-3 py-2 font-mono text-slate-600 tabular-nums">
                      {stu.phone}
                    </td>

                    {/* Auto-Synced: NRI / Management + Regular / WL Status */}
                    <td className="border-r border-slate-300 bg-slate-50/60 px-3 py-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span
                          className={`font-semibold ${
                            stu.category === 'NRI'
                              ? 'text-teal-800'
                              : stu.category === 'Management'
                              ? 'text-[#1E3A8A]'
                              : 'text-slate-700'
                          }`}
                        >
                          {stu.category}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            stu.listType === 'WL' ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {stu.listType === 'WL' ? 'WL' : 'Regular'}
                        </span>
                      </div>
                    </td>

                    {/* Editable (Vacant until entered): WhatsApp No */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="text"
                        disabled={isReadOnlyArchive}
                        aria-label={`WhatsApp Number for ${stu.name}`}
                        value={stu.whatsappNo}
                        placeholder="Enter WhatsApp..."
                        onChange={(e) =>
                          onUpdateStudentField(stu.id, {
                            whatsappNo: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="w-full rounded border border-transparent px-2 py-1 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums"
                      />
                    </td>

                    {/* Editable (Vacant until entered): Board */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <select
                        disabled={isReadOnlyArchive}
                        aria-label={`Board for ${stu.name}`}
                        value={stu.board}
                        onChange={(e) =>
                          onUpdateStudentField(stu.id, {
                            board: e.target.value as BoardType,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden ${
                          stu.board === '' ? 'text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        <option value="">-- Select --</option>
                        <option value="CBSE">CBSE</option>
                        <option value="State">State</option>
                        <option value="ICSE">ICSE</option>
                        <option value="Other">Other</option>
                      </select>
                    </td>

                    {/* Editable (Vacant until entered): Physics Marks */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        disabled={isReadOnlyArchive}
                        aria-label={`Physics Marks for ${stu.name}`}
                        value={stu.physicsMarks ?? ''}
                        placeholder="—"
                        onChange={(e) => handleMarkChange(stu, 'physicsMarks', e.target.value)}
                        className="spreadsheet-num w-full rounded border border-transparent px-2 py-1 text-right font-mono text-xs text-slate-900 placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums"
                      />
                    </td>

                    {/* Editable (Vacant until entered): Chemistry Marks */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        disabled={isReadOnlyArchive}
                        aria-label={`Chemistry Marks for ${stu.name}`}
                        value={stu.chemistryMarks ?? ''}
                        placeholder="—"
                        onChange={(e) => handleMarkChange(stu, 'chemistryMarks', e.target.value)}
                        className="spreadsheet-num w-full rounded border border-transparent px-2 py-1 text-right font-mono text-xs text-slate-900 placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums"
                      />
                    </td>

                    {/* Editable (Vacant until entered): Maths Marks */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        disabled={isReadOnlyArchive}
                        aria-label={`Maths Marks for ${stu.name}`}
                        value={stu.mathsMarks ?? ''}
                        placeholder="—"
                        onChange={(e) => handleMarkChange(stu, 'mathsMarks', e.target.value)}
                        className="spreadsheet-num w-full rounded border border-transparent px-2 py-1 text-right font-mono text-xs text-slate-900 placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums"
                      />
                    </td>

                    {/* Auto-calculated Total Marks (Sum of Physics + Chemistry + Maths, vacant until P/C/M entered) */}
                    <td className="border-r border-slate-200 bg-blue-50/30 px-1.5 py-1">
                      <div className="flex items-center justify-end gap-1">
                        <input
                          type="number"
                          min={0}
                          max={300}
                          disabled={isReadOnlyArchive || !stu.isTotalManualOverride}
                          aria-label={`Total Marks for ${stu.name}`}
                          value={stu.totalMarks ?? ''}
                          placeholder="Auto"
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            onUpdateStudentField(stu.id, {
                              totalMarks: raw === '' ? null : Math.max(0, Number(raw) || 0),
                              updatedAt: new Date().toISOString(),
                            });
                          }}
                          className={`spreadsheet-num w-14 rounded px-1.5 py-1 text-right font-mono text-xs font-bold placeholder:font-normal placeholder:text-slate-300 tabular-nums ${
                            stu.isTotalManualOverride
                              ? 'bg-white text-amber-800 ring-1 ring-amber-400'
                              : 'bg-transparent text-[#1E3A8A]'
                          }`}
                        />
                        {!isReadOnlyArchive && (
                          <button
                            type="button"
                            onClick={() => handleToggleManualTotalOverride(stu)}
                            title={
                              stu.isTotalManualOverride
                                ? 'Manual override active — click to restore auto-sum (Physics + Chemistry + Maths)'
                                : 'Auto-sum (Physics + Chemistry + Maths) active — click to manually override Total Marks'
                            }
                            aria-label={`Toggle manual total marks override for ${stu.name}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                          >
                            {stu.isTotalManualOverride ? (
                              <Unlock className="h-3 w-3 text-amber-600" />
                            ) : (
                              <Calculator className="h-3 w-3 text-[#1E3A8A]" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Editable (Vacant until entered): Plus Two (%) */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={100}
                        disabled={isReadOnlyArchive}
                        aria-label={`Plus Two Percentage for ${stu.name}`}
                        value={stu.plusTwoPercent ?? ''}
                        placeholder="—"
                        onChange={(e) =>
                          handleNullableNumberChange(stu.id, 'plusTwoPercent', e.target.value, 100, 0)
                        }
                        className={`spreadsheet-num w-full rounded border border-transparent px-2 py-1 text-right font-mono text-xs font-semibold placeholder:font-normal placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums ${
                          (stu.plusTwoPercent ?? 0) > 90 ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      />
                    </td>

                    {/* Editable (Vacant until entered): KEAM Score */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="number"
                        min={0}
                        max={600}
                        disabled={isReadOnlyArchive}
                        aria-label={`KEAM Score for ${stu.name}`}
                        value={stu.keamScore ?? ''}
                        placeholder="—"
                        onChange={(e) =>
                          handleNullableNumberChange(stu.id, 'keamScore', e.target.value, 600, 0)
                        }
                        className="spreadsheet-num w-full rounded border border-transparent px-2 py-1 text-right font-mono text-xs text-slate-800 placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums"
                      />
                    </td>

                    {/* Editable (Vacant until entered): KEAM Rank */}
                    <td className="border-r border-slate-200 px-1.5 py-1">
                      <input
                        type="number"
                        min={1}
                        disabled={isReadOnlyArchive}
                        aria-label={`KEAM Rank for ${stu.name}`}
                        value={stu.keamRank ?? ''}
                        placeholder="—"
                        onChange={(e) =>
                          handleNullableNumberChange(stu.id, 'keamRank', e.target.value, undefined, 1)
                        }
                        className="spreadsheet-num w-full rounded border border-transparent px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden tabular-nums"
                      />
                    </td>

                    {/* Editable (Vacant until entered): Remarks */}
                    <td className="px-1.5 py-1">
                      <input
                        type="text"
                        disabled={isReadOnlyArchive}
                        aria-label={`Remarks for ${stu.name}`}
                        value={stu.remarks}
                        onChange={(e) =>
                          onUpdateStudentField(stu.id, {
                            remarks: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        placeholder="Enter remarks..."
                        className="w-full rounded border border-transparent px-2 py-1 text-xs text-slate-700 placeholder:text-slate-300 hover:border-slate-200 hover:bg-slate-50 focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION B: Department Data Analytics Engine */}
      <div className="space-y-4">
        <div className="border-b border-slate-200 pb-2">
          <h2 className="font-display text-base font-bold text-slate-900">
            {department} Real-Time Data Analytics Engine
          </h2>
          <p className="text-xs text-slate-500">
            Dynamically computed from {branchStudents.length} synced {department} records (
            {branchStudents.filter((s) => s.listType === 'REGULAR').length} Regular ·{' '}
            {branchStudents.filter((s) => s.listType === 'WL').length} Waiting List ·{' '}
            {enteredCount} Academic Entered · {vacantCount} Vacant)
          </p>
        </div>

        <DepartmentAnalyticsPanel
          scopeTitle={`${department} Department`}
          scopeSubtitle={deptMeta.name}
          students={branchStudents}
          onDrillDownCategory={onDrillDownCategory}
        />
      </div>
    </div>
  );
};
