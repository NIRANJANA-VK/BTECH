import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Archive,
  ArrowUpRight,
  BarChart3,
  Clock,
  Database,
  FileSpreadsheet,
  FileText,
  Layers,
  MessageSquare,
  MousePointerClick,
} from 'lucide-react';
import {
  AdmissionCategory,
  DEPARTMENTS,
  DepartmentCode,
  InstitutionWorkspace,
  PortalId,
  StudentRecord,
} from '../types/admission';
import {
  computeCrossDepartmentCategoryData,
  computeWaitingListTrackerData,
  filterStudentsByBranch,
  filterStudentsByCategory,
} from '../utils/analytics';
import { exportToExcelWorkbook, exportToPdfReport } from '../utils/exportUtils';
import { DepartmentAnalyticsPanel } from './DepartmentAnalyticsPanel';

interface SuperAdminDashboardViewProps {
  institution: InstitutionWorkspace;
  students: StudentRecord[];
  unreadMessageCount: number;
  onDrillDown: (title: string, subtitle: string, students: StudentRecord[]) => void;
  onNavigateToPortal: (portal: PortalId) => void;
  onOpenMessaging: () => void;
  onOpenArchiveModal: () => void;
  onOpenSchemaModal: () => void;
}

export const SuperAdminDashboardView: React.FC<SuperAdminDashboardViewProps> = ({
  institution,
  students,
  unreadMessageCount,
  onDrillDown,
  onNavigateToPortal,
  onOpenMessaging,
  onOpenArchiveModal,
  onOpenSchemaModal,
}) => {
  const [selectedWlTab, setSelectedWlTab] = useState<DepartmentCode>('CSE');
  const [deptSectionMode, setDeptSectionMode] = useState<'ALL' | DepartmentCode>('CSE');

  const crossDeptCategoryData = computeCrossDepartmentCategoryData(students);
  const wlTrackerData = computeWaitingListTrackerData(students);
  const totalWlCount = wlTrackerData.reduce((acc, r) => acc + r.wlCount, 0);

  const activeWlRow = wlTrackerData.find((r) => r.department === selectedWlTab)!;

  const handleDrillDownCategory = (
    category: AdmissionCategory,
    filteredStudents: StudentRecord[],
    label: string
  ) => {
    onDrillDown(
      label,
      `${institution.collegeName} (${institution.activeSessionYear})`,
      filteredStudents
    );
  };

  const handleWlBarClick = (deptCode: DepartmentCode) => {
    setSelectedWlTab(deptCode);
    const row = wlTrackerData.find((r) => r.department === deptCode);
    if (!row) return;
    onDrillDown(
      `${deptCode} WL — Waiting List Students (${row.wlCount})`,
      `${row.departmentName} · ${institution.collegeName}`,
      row.students
    );
  };

  return (
    <div className="space-y-10">
      {/* Super Admin Executive Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-[#1E3A8A]">
              SUPER ADMIN COMMAND CENTER (DASHBOARD)
            </span>
            <span>·</span>
            <span>{institution.collegeName}</span>
            <span>·</span>
            <span className="font-mono">Session {institution.activeSessionYear}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
            Institution-Wide B.Tech Admissions & Cross-Department Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMessaging}
            className="flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/80 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100/80"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Admin Comms Channel</span>
            {unreadMessageCount > 0 && (
              <span className="ml-1 font-mono font-bold text-red-600">
                ({unreadMessageCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => exportToExcelWorkbook(institution, students, 'DASHBOARD')}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            <span>Export Multi-Sheet Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => exportToPdfReport(institution, students, 'DASHBOARD')}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-[#1E3A8A]" />
            <span>Export PDF Report</span>
          </button>

          <button
            type="button"
            onClick={onOpenArchiveModal}
            className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-900"
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Export & Start New Session</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: Combined Institution Analytics (Aggregated across all 7 branches) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              01. Combined Institution Analytics (All 7 Engineering Branches)
            </h2>
            <p className="text-xs text-slate-500">
              College-wide KPIs, overall High Performers (&gt;90% Plus Two), overall Top 7 PCM scorers, and overall Top KEAM Ranks
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSchemaModal}
            className="flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline"
          >
            <Database className="h-3.5 w-3.5" />
            <span>Inspect Supabase PostgreSQL & RLS Schema</span>
          </button>
        </div>

        <DepartmentAnalyticsPanel
          scopeTitle="Combined Institution (All 7 Branches)"
          scopeSubtitle="Aggregated across CSE, CSDS, CSBS, CE, MECH, EC, and EEE"
          students={students}
          onDrillDownCategory={handleDrillDownCategory}
        />
      </section>

      {/* SECTION 2: Cross-Department Category Bar Graph (Management vs. NRI across all 7 branches) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#1E3A8A]" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  02. Cross-Department Category Bar Graph (Management vs. NRI)
                </h2>
                <p className="text-xs text-slate-500">
                  Comparing Management and NRI student counts across all 7 branches · Click any bar to drill down
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-medium text-[#1E3A8A]">
              <MousePointerClick className="h-3.5 w-3.5" />
              Interactive Drill-Down
            </span>
          </div>

          <div className="p-5">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={crossDeptCategoryData}
                  margin={{ top: 10, right: 20, left: -10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="Management"
                    name="Management Quota"
                    fill="#1E3A8A"
                    radius={[3, 3, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data: unknown) => {
                      const item = data as { department?: DepartmentCode; payload?: { department?: DepartmentCode } };
                      const dept = item?.department || item?.payload?.department;
                      if (dept) {
                        const list = filterStudentsByCategory(students, 'Management', dept);
                        onDrillDown(
                          `${dept} — Management Category Students (${list.length})`,
                          `${institution.collegeName}`,
                          list
                        );
                      }
                    }}
                  />
                  <Bar
                    dataKey="NRI"
                    name="NRI Quota"
                    fill="#0D9488"
                    radius={[3, 3, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data: unknown) => {
                      const item = data as { department?: DepartmentCode; payload?: { department?: DepartmentCode } };
                      const dept = item?.department || item?.payload?.department;
                      if (dept) {
                        const list = filterStudentsByCategory(students, 'NRI', dept);
                        onDrillDown(
                          `${dept} — NRI Category Students (${list.length})`,
                          `${institution.collegeName}`,
                          list
                        );
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Cross-Department Category Drill-Down Table Matrix */}
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-5">
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Cross-Department Quota Matrix (Click Count to Inspect)
            </h3>
            <p className="text-xs text-slate-500">
              Direct drill-down into Management or NRI records for each branch
            </p>
          </div>

          <div className="p-4">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Branch</th>
                  <th className="py-2 pr-2 text-right font-semibold">Merit</th>
                  <th className="py-2 pr-2 text-right font-semibold">Management</th>
                  <th className="py-2 pr-2 text-right font-semibold">NRI</th>
                  <th className="py-2 text-right font-semibold">Mgmt + NRI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {crossDeptCategoryData.map((row) => (
                  <tr key={row.department} className="hover:bg-slate-50">
                    <td className="py-2 pr-2 font-mono font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => onNavigateToPortal(row.department)}
                        className="flex items-center gap-1 hover:text-[#1E3A8A] hover:underline"
                      >
                        <span>{row.department}</span>
                        <ArrowUpRight className="h-3 w-3 text-slate-400" />
                      </button>
                    </td>
                    <td className="py-2 pr-2 text-right font-mono text-slate-600 tabular-nums">
                      {row.Merit}
                    </td>
                    <td className="py-2 pr-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const list = filterStudentsByCategory(students, 'Management', row.department);
                          onDrillDown(
                            `${row.department} — Management Category Students (${list.length})`,
                            institution.collegeName,
                            list
                          );
                        }}
                        className="rounded px-2 py-0.5 font-mono font-semibold text-[#1E3A8A] hover:bg-blue-50 tabular-nums"
                      >
                        {row.Management}
                      </button>
                    </td>
                    <td className="py-2 pr-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const list = filterStudentsByCategory(students, 'NRI', row.department);
                          onDrillDown(
                            `${row.department} — NRI Category Students (${list.length})`,
                            institution.collegeName,
                            list
                          );
                        }}
                        className="rounded px-2 py-0.5 font-mono font-semibold text-teal-700 hover:bg-teal-50 tabular-nums"
                      >
                        {row.NRI}
                      </button>
                    </td>
                    <td className="py-2 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {row.totalMgmtNri}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 3: Dedicated Waiting List (WL) Tracker */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-amber-700" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                03. Dedicated Waiting List (WL) Tracker — All 7 Branches ({totalWlCount} Total WL)
              </h2>
              <p className="text-xs text-slate-500">
                Interactive WL Bar Chart + Separate list views for CSE WL, CSDS WL, CSBS WL, CE WL, MECH WL, EC WL, and EEE WL
              </p>
            </div>
          </div>

          <span className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
            <MousePointerClick className="h-3.5 w-3.5" />
            Click any department bar or WL tab to inspect waiting list records
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Interactive WL Bar Chart */}
          <div className="p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Waiting List Count by Department</span>
              <span className="font-mono text-amber-800">Click bar for modal drill-down</span>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={wlTrackerData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    cursor={{ fill: '#FEF3C7' }}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #F59E0B',
                    }}
                  />
                  <Bar
                    dataKey="wlCount"
                    name="Waiting List (WL) Students"
                    fill="#D97706"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data: unknown) => {
                      const item = data as { department?: DepartmentCode; payload?: { department?: DepartmentCode } };
                      const dept = item?.department || item?.payload?.department;
                      if (dept) {
                        handleWlBarClick(dept);
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Quick Clickable WL Count Grid */}
            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {wlTrackerData.map((row) => (
                <button
                  key={row.department}
                  type="button"
                  onClick={() => handleWlBarClick(row.department)}
                  className="flex flex-col items-center rounded border border-slate-200 bg-slate-50 p-2 text-center transition-colors hover:border-amber-500 hover:bg-amber-50/50"
                >
                  <span className="font-mono text-[11px] font-semibold text-slate-700">
                    {row.department} WL
                  </span>
                  <span className="mt-0.5 font-mono text-sm font-bold text-amber-800 tabular-nums">
                    {row.wlCount}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Separate WL List Views (CSE WL through EEE WL) */}
          <div className="flex flex-col lg:col-span-7">
            <div className="flex flex-wrap items-center border-b border-slate-200 bg-slate-50/60 px-3 pt-2">
              {wlTrackerData.map((row) => {
                const isSelected = selectedWlTab === row.department;
                return (
                  <button
                    key={row.department}
                    type="button"
                    onClick={() => setSelectedWlTab(row.department)}
                    className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'border-amber-600 bg-white text-amber-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="font-mono">{row.department} WL</span>
                    <span className="ml-1 font-mono text-[11px] font-normal text-slate-500">
                      ({row.wlCount})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {selectedWlTab} WL — Waiting List Candidates ({activeWlRow.wlCount})
                  </h3>
                  <p className="text-xs text-slate-500">{activeWlRow.departmentName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleWlBarClick(selectedWlTab)}
                  className="rounded border border-amber-300 bg-amber-50/70 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Open Full {selectedWlTab} WL Modal
                </button>
              </div>

              {activeWlRow.students.length === 0 ? (
                <div className="rounded border border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
                  No waiting list candidates currently recorded in {selectedWlTab} WL.
                </div>
              ) : (
                <div className="overflow-x-auto rounded border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3 py-2 font-semibold">WL #</th>
                        <th className="px-3 py-2 font-semibold">Name of Student</th>
                        <th className="px-3 py-2 font-semibold">Phone</th>
                        <th className="px-3 py-2 font-semibold">Category</th>
                        <th className="px-3 py-2 text-right font-semibold">PCM (/300)</th>
                        <th className="px-3 py-2 text-right font-semibold">+2 (%)</th>
                        <th className="px-3 py-2 text-right font-semibold">KEAM Rank</th>
                        <th className="px-3 py-2 font-semibold">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {activeWlRow.students.map((stu, idx) => (
                        <tr key={stu.id} className="hover:bg-amber-50/30">
                          <td className="px-3 py-2 font-mono font-semibold text-amber-800 tabular-nums">
                            WL #{idx + 1}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900">{stu.name}</td>
                          <td className="px-3 py-2 font-mono text-slate-600 tabular-nums">
                            {stu.phone}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-800">{stu.category}</td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {stu.totalMarks !== null ? stu.totalMarks : 'Vacant'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-[#1E3A8A] tabular-nums">
                            {stu.plusTwoPercent !== null
                              ? `${stu.plusTwoPercent.toFixed(1)}%`
                              : 'Vacant'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {stu.keamRank !== null ? `#${stu.keamRank}` : 'Vacant'}
                          </td>
                          <td className="max-w-[180px] truncate px-3 py-2 text-slate-500">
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
      </section>

      {/* SECTION 4: Department-Wise Analytics Sections (CSE, CSDS, CSBS, CE, MECH, EC, EEE) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#1E3A8A]" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                04. Department-Wise Complete Analytics Sections (CSE through EEE)
              </h2>
              <p className="text-xs text-slate-500">
                Inspect each department&apos;s complete analytics separately or expand all 7 departments stacked
              </p>
            </div>
          </div>

          {/* Quick Jump / Tab Navigation across all 7 Departments + Show All 7 */}
          <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept.code}
                type="button"
                onClick={() => setDeptSectionMode(dept.code)}
                className={`rounded px-3 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  deptSectionMode === dept.code
                    ? 'bg-[#1E3A8A] text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {dept.code}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDeptSectionMode('ALL')}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                deptSectionMode === 'ALL'
                  ? 'bg-[#1E3A8A] text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              Show All 7 Stacked
            </button>
          </div>
        </div>

        {(deptSectionMode === 'ALL'
          ? DEPARTMENTS
          : DEPARTMENTS.filter((d) => d.code === deptSectionMode)
        ).map((dept) => {
          const deptStudents = filterStudentsByBranch(students, dept.code);
          return (
            <div
              key={dept.code}
              className="rounded-lg border border-slate-200 bg-slate-50/50 p-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-[#1E3A8A]">
                      {dept.code}
                    </span>
                    <span className="text-slate-300">·</span>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {dept.name} — Department Analytics Report
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Sanctioned Intake: {dept.sanctionedIntake} · Active Records: {deptStudents.length}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateToPortal(dept.code)}
                  className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Open {dept.code} Spreadsheet Portal</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <DepartmentAnalyticsPanel
                scopeTitle={`${dept.code} (${dept.shortName})`}
                scopeSubtitle={dept.name}
                students={deptStudents}
                onDrillDownCategory={handleDrillDownCategory}
              />
            </div>
          );
        })}
      </section>
    </div>
  );
};
