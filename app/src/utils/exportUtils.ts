import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DEPARTMENTS,
  DepartmentCode,
  InstitutionWorkspace,
  PortalId,
  StudentRecord,
} from '../types/admission';
import { computeDepartmentAnalytics, filterStudentsByBranch } from './analytics';

/**
 * Generates and downloads a multi-sheet Excel (.xlsx) workbook preserving all tabs and sub-tabs.
 */
export function exportToExcelWorkbook(
  institution: InstitutionWorkspace,
  students: StudentRecord[],
  scopePortal: PortalId,
  customFilenamePrefix?: string
): void {
  const wb = XLSX.utils.book_new();

  const formatRows = (list: StudentRecord[]) =>
    list.map((s, idx) => ({
      'Sl. No': idx + 1,
      'Name of Student': s.name,
      'Phone Number': s.phone,
      'Admission Category': s.category,
      'List Status': s.listType,
      'WhatsApp No': s.whatsappNo || '',
      Board: s.board || '',
      'Physics Marks': s.physicsMarks ?? '',
      'Chemistry Marks': s.chemistryMarks ?? '',
      'Maths Marks': s.mathsMarks ?? '',
      'Total Marks (PCM)': s.totalMarks ?? '',
      'Plus Two (%)': s.plusTwoPercent ?? '',
      'KEAM Score': s.keamScore ?? '',
      'KEAM Rank': s.keamRank ?? '',
      Remarks: s.remarks || '',
    }));

  if (scopePortal === 'DASHBOARD' || scopePortal === 'ADMISSION') {
    const summaryRows = DEPARTMENTS.map((dept) => {
      const deptStudents = filterStudentsByBranch(students, dept.code);
      const report = computeDepartmentAnalytics(deptStudents);
      return {
        Branch: dept.code,
        'Department Name': dept.name,
        'Total Students': report.totalStudents,
        'Regular List': report.regularCount,
        'Waiting List (WL)': report.wlCount,
        'Academic Data Entered': report.academicEnteredCount,
        'Academic Data Vacant': report.academicVacantCount,
        'Management Count': report.categoryComparison.managementCount,
        'NRI Count': report.categoryComparison.nriCount,
        'Merit Count': report.categoryComparison.meritCount,
        'Avg PCM Total (/300)': report.avgPcmMarks || 'Pending',
        'Avg Plus Two (%)': report.avgPlusTwoPercent || 'Pending',
        'Best KEAM Rank': report.bestKeamRank ?? 'Pending',
      };
    });
    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Institution_Summary');

    for (const dept of DEPARTMENTS) {
      const regStudents = filterStudentsByBranch(students, dept.code, 'REGULAR');
      const wlStudents = filterStudentsByBranch(students, dept.code, 'WL');

      const regSheet = XLSX.utils.json_to_sheet(
        regStudents.length > 0
          ? formatRows(regStudents)
          : [{ 'Sl. No': '-', 'Name of Student': 'No Regular records' }]
      );
      XLSX.utils.book_append_sheet(wb, regSheet, `${dept.code}`);

      const wlSheet = XLSX.utils.json_to_sheet(
        wlStudents.length > 0
          ? formatRows(wlStudents)
          : [{ 'Sl. No': '-', 'Name of Student': 'No Waiting List records' }]
      );
      XLSX.utils.book_append_sheet(wb, wlSheet, `${dept.code}_WL`);
    }
  } else {
    const deptCode = scopePortal as DepartmentCode;
    const deptStudents = filterStudentsByBranch(students, deptCode);
    const report = computeDepartmentAnalytics(deptStudents);

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(formatRows(deptStudents)),
      `${deptCode}_Complete_Roster`
    );

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(formatRows(deptStudents.filter((s) => s.listType === 'REGULAR'))),
      `${deptCode}_Regular`
    );

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(formatRows(deptStudents.filter((s) => s.listType === 'WL'))),
      `${deptCode}_WL`
    );

    const analyticsRows = [
      { Metric: 'Department', Value: deptCode },
      { Metric: 'Total Synced Students', Value: report.totalStudents },
      { Metric: 'Regular Students', Value: report.regularCount },
      { Metric: 'Waiting List (WL) Students', Value: report.wlCount },
      { Metric: 'Academic Records Entered by Dept Admin', Value: report.academicEnteredCount },
      { Metric: 'Academic Records Vacant', Value: report.academicVacantCount },
      { Metric: 'Management Quota Count', Value: report.categoryComparison.managementCount },
      { Metric: 'NRI Quota Count', Value: report.categoryComparison.nriCount },
      { Metric: 'Average PCM Marks (/300)', Value: report.avgPcmMarks || 'Pending' },
      { Metric: 'Average Plus Two (%)', Value: report.avgPlusTwoPercent || 'Pending' },
      { Metric: 'Best KEAM Rank', Value: report.bestKeamRank ?? 'Pending' },
    ];
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(analyticsRows),
      `${deptCode}_Analytics_KPIs`
    );
  }

  const prefix = customFilenamePrefix || `${institution.collegeCode}_${scopePortal}_${institution.activeSessionYear}`;
  const cleanName = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `${cleanName}_Report.xlsx`);
}

/**
 * Generates and downloads a formatted PDF Report including KPI summaries, analytics tables, and student roster.
 */
export function exportToPdfReport(
  institution: InstitutionWorkspace,
  students: StudentRecord[],
  scopePortal: PortalId,
  customTitle?: string
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const isInstitutionWide = scopePortal === 'DASHBOARD' || scopePortal === 'ADMISSION';
  const targetStudents = isInstitutionWide
    ? students
    : filterStudentsByBranch(students, scopePortal as DepartmentCode);

  const report = computeDepartmentAnalytics(targetStudents);

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(
    customTitle ||
      `${institution.collegeName} (${institution.collegeCode}) — ${scopePortal} Analytics & Roster Report`,
    40,
    40
  );

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Academic Session: ${institution.activeSessionYear}   |   Generated: ${new Date().toLocaleString()}   |   Total Synced: ${report.totalStudents} (Academic Entered: ${report.academicEnteredCount}, Vacant: ${report.academicVacantCount})`,
    40,
    58
  );

  autoTable(doc, {
    startY: 72,
    head: [[
      'Total Students',
      'Regular / WL Ratio',
      'Management Count',
      'NRI Count',
      'Avg PCM Marks (/300)',
      'Avg Plus Two (%)',
      'Best KEAM Rank',
    ]],
    body: [[
      String(report.totalStudents),
      `${report.regularCount} Reg (${report.regularRatioPercent}%) / ${report.wlCount} WL (${report.wlRatioPercent}%)`,
      String(report.categoryComparison.managementCount),
      String(report.categoryComparison.nriCount),
      report.academicEnteredCount > 0 ? String(report.avgPcmMarks) : 'Vacant',
      report.academicEnteredCount > 0 ? `${report.avgPlusTwoPercent}%` : 'Vacant',
      report.bestKeamRank ? `#${report.bestKeamRank}` : 'Vacant',
    ]],
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [15, 23, 42] },
  });

  const rosterStartY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 140) + 24;

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Complete Student Roster (${scopePortal})`, 40, rosterStartY);

  autoTable(doc, {
    startY: rosterStartY + 8,
    head: [[
      'Sl.',
      'Branch',
      'Status',
      'Name of Student',
      'Phone',
      'Category',
      'WhatsApp',
      'Board',
      'Phy',
      'Chem',
      'Math',
      'Total',
      '+2 (%)',
      'KEAM Score',
      'KEAM Rank',
      'Remarks',
    ]],
    body: targetStudents.map((s, i) => [
      String(i + 1),
      s.department,
      s.listType,
      s.name,
      s.phone,
      s.category,
      s.whatsappNo || 'Vacant',
      s.board || 'Vacant',
      s.physicsMarks !== null ? String(s.physicsMarks) : '—',
      s.chemistryMarks !== null ? String(s.chemistryMarks) : '—',
      s.mathsMarks !== null ? String(s.mathsMarks) : '—',
      s.totalMarks !== null ? String(s.totalMarks) : '—',
      s.plusTwoPercent !== null ? `${s.plusTwoPercent}%` : '—',
      s.keamScore !== null ? String(s.keamScore) : '—',
      s.keamRank !== null ? `#${s.keamRank}` : '—',
      s.remarks || '—',
    ]),
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
  });

  const cleanName = `${institution.collegeCode}_${scopePortal}_${institution.activeSessionYear}`.replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );
  doc.save(`${cleanName}_Analytics_Report.pdf`);
}
