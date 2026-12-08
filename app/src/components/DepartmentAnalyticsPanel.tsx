import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Award, BarChart3, MousePointerClick, Trophy } from 'lucide-react';
import { AdmissionCategory, StudentRecord } from '../types/admission';
import { computeDepartmentAnalytics } from '../utils/analytics';

interface DepartmentAnalyticsPanelProps {
  scopeTitle: string;
  scopeSubtitle?: string;
  students: StudentRecord[];
  onDrillDownCategory: (category: AdmissionCategory, filteredStudents: StudentRecord[], label: string) => void;
}

export const DepartmentAnalyticsPanel: React.FC<DepartmentAnalyticsPanelProps> = ({
  scopeTitle,
  scopeSubtitle,
  students,
  onDrillDownCategory,
}) => {
  const report = computeDepartmentAnalytics(students);

  const handleCategoryClick = (category: 'Management' | 'NRI') => {
    const barItem = report.categoryComparison.bars.find((b) => b.category === category);
    if (!barItem) return;
    onDrillDownCategory(
      category,
      barItem.students,
      `${scopeTitle} — ${category} Category Students (${barItem.count})`
    );
  };

  return (
    <div className="space-y-6">
      {/* 5. Comprehensive Student Efficiency Metrics (KPI Row) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Total Synced from Admission</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.totalStudents}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums">
            <span className="text-emerald-700">{report.regularCount} Reg</span>
            <span>·</span>
            <span className="text-amber-700">{report.wlCount} WL</span>
            <span>·</span>
            <span className="text-slate-500">{report.academicVacantCount} Vacant</span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Average PCM Marks</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.pcmAnalysis.top7Scorers.length > 0 ? (
              <>
                {report.avgPcmMarks}
                <span className="text-sm font-normal text-slate-400"> / 300</span>
              </>
            ) : (
              <span className="text-base font-medium text-slate-400">Vacant</span>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {report.pcmAnalysis.top7Scorers.length > 0
              ? 'Physics + Chemistry + Maths mean'
              : 'Awaiting Dept Admin entry'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Average Plus Two (%)</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#1E3A8A] tabular-nums">
            {report.plusTwoAnalysis.highPerformers.length > 0 ? (
              `${report.avgPlusTwoPercent}%`
            ) : (
              <span className="text-base font-medium text-slate-400">Vacant</span>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {report.plusTwoAnalysis.highPerformers.length === 0
              ? 'Awaiting Dept Admin entry'
              : report.plusTwoAnalysis.isFallbackTop5
              ? '0 above 90% (Top 5 fallback active)'
              : `${report.plusTwoAnalysis.highPerformers.length} students > 90%`}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Best KEAM Rank</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.bestKeamRank ? (
              `#${report.bestKeamRank}`
            ) : (
              <span className="text-base font-medium text-slate-400">Vacant</span>
            )}
          </div>
          <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            {report.bestKeamRank ? `Avg KEAM Score: ${report.avgKeamScore}` : 'Awaiting KEAM entry'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Management + NRI Total</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.categoryComparison.totalManagementAndNri}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums">
            <span>Mgmt: {report.categoryComparison.managementCount}</span>
            <span>·</span>
            <span>NRI: {report.categoryComparison.nriCount}</span>
            <span>·</span>
            <span>Merit: {report.categoryComparison.meritCount}</span>
          </div>
        </div>
      </div>

      {/* Row 2: Plus Two (%) Performance + PCM Total Marks Analysis (Top 7 & Lowest) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Plus Two (%) Performance Card */}
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                1. Plus Two (%) Performance — {scopeTitle}
              </h3>
              <p className="text-xs text-slate-500">
                {report.plusTwoAnalysis.highPerformers.length === 0
                  ? 'Vacant until Plus Two (%) is entered by the respective Department Admin'
                  : report.plusTwoAnalysis.isFallbackTop5
                  ? 'Fallback Rule Active: No student > 90%, showing Top 5 highest descending'
                  : `High Performers Rule: Displaying all ${report.plusTwoAnalysis.highPerformers.length} students with Plus Two (%) > 90%`}
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-[#1E3A8A]">
              {report.plusTwoAnalysis.highPerformers.length === 0
                ? 'Awaiting Entry'
                : report.plusTwoAnalysis.isFallbackTop5
                ? 'Top 5 Fallback'
                : '> 90% Criterion'}
            </span>
          </div>

          {report.plusTwoAnalysis.highPerformers.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <p className="text-xs font-semibold text-slate-700">
                Plus Two (%) Data Currently Vacant
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Only Sl. No, Student Name, Phone Number, and NRI/Management Category are auto-filled
                from the ADMISSION page. Enter Plus Two (%) in the department spreadsheet above to
                populate High &amp; Lowest Performers.
              </p>
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {/* High Performers (Descending) */}
              <div className="p-4">
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-emerald-800">
                  <span className="flex items-center gap-1">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    {report.plusTwoAnalysis.isFallbackTop5
                      ? 'Top 5 Highest Plus Two (%)'
                      : 'High Performers (> 90%)'}
                  </span>
                  <span className="font-mono text-[11px] font-normal text-slate-500">Descending</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-2 font-medium">#</th>
                        <th className="py-1.5 pr-2 font-medium">Name of Student</th>
                        <th className="py-1.5 text-right font-medium">Plus Two (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.plusTwoAnalysis.highPerformers.map((stu, idx) => (
                        <tr key={stu.id} className="hover:bg-slate-50">
                          <td className="py-1.5 pr-2 font-mono text-slate-400 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 pr-2 font-medium text-slate-900">
                            <div>{stu.name}</div>
                            <div className="text-[11px] font-normal text-slate-500">
                              {stu.department} · {stu.listType === 'WL' ? 'WL' : 'Regular'}
                              {stu.board ? ` · ${stu.board}` : ''}
                            </div>
                          </td>
                          <td className="py-1.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                            {(stu.plusTwoPercent ?? 0).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lowest Performers (Ascending) */}
              <div className="p-4">
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-amber-800">
                  <span className="flex items-center gap-1">
                    <ArrowDownRight className="h-3.5 w-3.5" />
                    Lowest Performers (Plus Two %)
                  </span>
                  <span className="font-mono text-[11px] font-normal text-slate-500">Ascending</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-2 font-medium">#</th>
                        <th className="py-1.5 pr-2 font-medium">Name of Student</th>
                        <th className="py-1.5 text-right font-medium">Plus Two (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.plusTwoAnalysis.lowestPerformers.map((stu, idx) => (
                        <tr key={stu.id} className="hover:bg-slate-50">
                          <td className="py-1.5 pr-2 font-mono text-slate-400 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 pr-2 font-medium text-slate-900">
                            <div>{stu.name}</div>
                            <div className="text-[11px] font-normal text-slate-500">
                              {stu.department} · {stu.listType === 'WL' ? 'WL' : 'Regular'}
                            </div>
                          </td>
                          <td className="py-1.5 text-right font-mono font-semibold text-amber-700 tabular-nums">
                            {(stu.plusTwoPercent ?? 0).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. PCM Total Marks Analysis (Physics + Chemistry + Maths) */}
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                2. PCM Total Marks Analysis (Phy + Chem + Maths)
              </h3>
              <p className="text-xs text-slate-500">
                Top 7 highest scorers in descending order &amp; lowest scorers in ascending order
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-slate-700">Max 300 Marks</span>
          </div>

          {report.pcmAnalysis.top7Scorers.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <p className="text-xs font-semibold text-slate-700">
                Physics, Chemistry &amp; Maths Marks Currently Vacant
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Enter Physics, Chemistry, and Maths marks in the department spreadsheet above. Total
                Marks automatically calculates as Physics + Chemistry + Maths and updates Top 7 &amp;
                Lowest PCM scorers here.
              </p>
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {/* Top 7 Scorers (Descending) */}
              <div className="p-4">
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#1E3A8A]">
                  <span className="flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5" />
                    Top 7 Highest PCM Scorers
                  </span>
                  <span className="font-mono text-[11px] font-normal text-slate-500">Descending</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-2 font-medium">#</th>
                        <th className="py-1.5 pr-2 font-medium">Name (P / C / M)</th>
                        <th className="py-1.5 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.pcmAnalysis.top7Scorers.map((stu, idx) => (
                        <tr key={stu.id} className="hover:bg-slate-50">
                          <td className="py-1.5 pr-2 font-mono text-slate-400 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 pr-2 font-medium text-slate-900">
                            <div>{stu.name}</div>
                            <div className="font-mono text-[11px] font-normal text-slate-500 tabular-nums">
                              {stu.physicsMarks ?? 0}P + {stu.chemistryMarks ?? 0}C +{' '}
                              {stu.mathsMarks ?? 0}M
                            </div>
                          </td>
                          <td className="py-1.5 text-right font-mono font-bold text-[#1E3A8A] tabular-nums">
                            {stu.totalMarks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lowest PCM Scorers (Ascending) */}
              <div className="p-4">
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center gap-1">
                    <ArrowDownRight className="h-3.5 w-3.5 text-amber-700" />
                    Lowest PCM Total Marks
                  </span>
                  <span className="font-mono text-[11px] font-normal text-slate-500">Ascending</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-2 font-medium">#</th>
                        <th className="py-1.5 pr-2 font-medium">Name (P / C / M)</th>
                        <th className="py-1.5 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.pcmAnalysis.lowestScorers.map((stu, idx) => (
                        <tr key={stu.id} className="hover:bg-slate-50">
                          <td className="py-1.5 pr-2 font-mono text-slate-400 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 pr-2 font-medium text-slate-900">
                            <div>{stu.name}</div>
                            <div className="font-mono text-[11px] font-normal text-slate-500 tabular-nums">
                              {stu.physicsMarks ?? 0}P + {stu.chemistryMarks ?? 0}C +{' '}
                              {stu.mathsMarks ?? 0}M
                            </div>
                          </td>
                          <td className="py-1.5 text-right font-mono font-semibold text-amber-700 tabular-nums">
                            {stu.totalMarks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: 3. Top KEAM Ranks + 4. Interactive Category Bar Graph (Management vs. NRI) + 5. Board/KEAM Efficiency */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 3. Top KEAM Ranks (Ascending Order - Best Rank First) */}
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#1E3A8A]" />
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  3. Top KEAM Ranks (Best Rank First)
                </h3>
                <p className="text-xs text-slate-500">Sorted by KEAM Rank in ascending order</p>
              </div>
            </div>
            <span className="font-mono text-xs text-slate-500">Ascending</span>
          </div>

          <div className="p-4">
            {report.topKeamRanks.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-xs font-semibold text-slate-700">KEAM Score &amp; Rank Currently Vacant</p>
                <p className="mt-1 text-xs text-slate-500">
                  Enter KEAM Score and KEAM Rank in the department spreadsheet above to rank candidates.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2 font-semibold">Order</th>
                    <th className="py-2 pr-2 font-semibold">Student Name</th>
                    <th className="py-2 pr-2 text-right font-semibold">KEAM Score</th>
                    <th className="py-2 text-right font-semibold">KEAM Rank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.topKeamRanks.map((stu, idx) => (
                    <tr key={stu.id} className="hover:bg-slate-50">
                      <td className="py-2 pr-2 font-mono text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="py-2 pr-2 font-medium text-slate-900">
                        <div>{stu.name}</div>
                        <div className="text-[11px] font-normal text-slate-500">
                          {stu.department} · {stu.category} · {stu.listType === 'WL' ? 'WL' : 'Regular'}
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-right font-mono text-slate-700 tabular-nums">
                        {stu.keamScore ?? '—'}
                      </td>
                      <td className="py-2 text-right font-mono font-bold text-[#1E3A8A] tabular-nums">
                        #{stu.keamRank}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* 4. Interactive Category Bar Graph (Management vs. NRI with Click-to-Drill-Down) */}
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#1E3A8A]" />
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  4. Management vs. NRI Comparison
                </h3>
                <p className="text-xs text-slate-500">
                  Total Management + NRI: {report.categoryComparison.totalManagementAndNri} students
                </p>
              </div>
            </div>
          </div>

          <div className="p-4">
            <div className="mb-3 flex items-center justify-between rounded-md border border-blue-100 bg-blue-50/40 px-3 py-2 text-xs text-slate-700">
              <span className="flex items-center gap-1.5 font-medium text-[#1E3A8A]">
                <MousePointerClick className="h-3.5 w-3.5" />
                Click any bar or count button below to inspect students
              </span>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.categoryComparison.bars}
                  margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Students"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data: unknown) => {
                      const item = data as { category?: string; payload?: { category?: string } };
                      const cat = item?.category || item?.payload?.category;
                      if (cat === 'Management' || cat === 'NRI') {
                        handleCategoryClick(cat);
                      }
                    }}
                  >
                    {report.categoryComparison.bars.map((entry) => (
                      <Cell
                        key={entry.category}
                        fill={entry.category === 'Management' ? '#1E3A8A' : '#0D9488'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Interactive Drill-Down Count Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleCategoryClick('Management')}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition-colors hover:border-[#1E3A8A] hover:bg-blue-50/40"
              >
                <div>
                  <div className="font-semibold text-slate-900">Management</div>
                  <div className="text-[11px] text-slate-500">Click to view list</div>
                </div>
                <span className="font-mono text-base font-bold text-[#1E3A8A] tabular-nums">
                  {report.categoryComparison.managementCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCategoryClick('NRI')}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition-colors hover:border-teal-700 hover:bg-teal-50/40"
              >
                <div>
                  <div className="font-semibold text-slate-900">NRI Quota</div>
                  <div className="text-[11px] text-slate-500">Click to view list</div>
                </div>
                <span className="font-mono text-base font-bold text-teal-700 tabular-nums">
                  {report.categoryComparison.nriCount}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 5. Board Distribution & KEAM Score Distribution */}
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-3">
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              5. Board &amp; KEAM Efficiency
            </h3>
            <p className="text-xs text-slate-500">
              {scopeSubtitle || 'Syllabus & Score Distribution'}
            </p>
          </div>

          <div className="space-y-4 p-4 text-xs">
            <div>
              <div className="mb-2 font-semibold text-slate-700">Board-Wise Distribution</div>
              <div className="space-y-2">
                {report.boardDistribution.map((b) => (
                  <div key={b.board}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-slate-700">{b.board}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {b.count} ({b.percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-[#1E3A8A]"
                        style={{ width: `${Math.min(100, b.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <div className="mb-2 font-semibold text-slate-700">KEAM Score Distribution</div>
              <div className="space-y-1.5">
                {report.keamScoreDistribution.map((bucket) => (
                  <div key={bucket.range} className="flex items-center justify-between">
                    <span className="font-mono text-slate-600">{bucket.range}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {bucket.count} students
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
