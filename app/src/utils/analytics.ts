import {
  AdmissionCategory,
  BoardType,
  DEPARTMENTS,
  DepartmentCode,
  StudentRecord,
} from '../types/admission';

export interface PlusTwoAnalysis {
  highPerformers: StudentRecord[];
  isFallbackTop5: boolean;
  lowestPerformers: StudentRecord[];
}

export interface PcmTotalAnalysis {
  top7Scorers: StudentRecord[];
  lowestScorers: StudentRecord[];
}

export interface CategoryComparisonItem {
  category: 'Management' | 'NRI';
  count: number;
  regularCount: number;
  wlCount: number;
  students: StudentRecord[];
}

export interface BoardDistributionItem {
  board: string;
  count: number;
  percentage: number;
}

export interface KeamDistributionBucket {
  range: string;
  count: number;
}

export interface DepartmentAnalyticsReport {
  totalStudents: number;
  regularCount: number;
  wlCount: number;
  regularRatioPercent: number;
  wlRatioPercent: number;
  academicEnteredCount: number;
  academicVacantCount: number;
  avgPcmMarks: number;
  avgPlusTwoPercent: number;
  avgKeamScore: number;
  bestKeamRank: number | null;
  plusTwoAnalysis: PlusTwoAnalysis;
  pcmAnalysis: PcmTotalAnalysis;
  topKeamRanks: StudentRecord[];
  categoryComparison: {
    managementCount: number;
    nriCount: number;
    meritCount: number;
    totalManagementAndNri: number;
    bars: CategoryComparisonItem[];
  };
  boardDistribution: BoardDistributionItem[];
  keamScoreDistribution: KeamDistributionBucket[];
}

export interface CrossDepartmentCategoryRow {
  department: DepartmentCode;
  Management: number;
  NRI: number;
  Merit: number;
  totalMgmtNri: number;
}

export interface CrossDepartmentWaitingListRow {
  department: DepartmentCode;
  departmentName: string;
  wlCount: number;
  regularCount: number;
  students: StudentRecord[];
}

/**
 * Calculates PCM Total Marks from Physics, Chemistry, and Maths unless manual override is active.
 * Returns null (vacant) when all three subject marks are vacant (null).
 */
export function computePcmTotal(
  physics: number | null,
  chemistry: number | null,
  maths: number | null,
  manualOverride?: boolean,
  existingTotal?: number | null
): number | null {
  if (manualOverride && typeof existingTotal === 'number' && !Number.isNaN(existingTotal)) {
    return Math.max(0, Math.round(existingTotal));
  }
  if (physics === null && chemistry === null && maths === null) {
    return null;
  }
  const p = typeof physics === 'number' && Number.isFinite(physics) ? physics : 0;
  const c = typeof chemistry === 'number' && Number.isFinite(chemistry) ? chemistry : 0;
  const m = typeof maths === 'number' && Number.isFinite(maths) ? maths : 0;
  return Math.max(0, Math.round(p + c + m));
}

/**
 * 1. Plus Two (%) Performance Rule (among students with Plus Two % entered):
 * - High Performers: If one or more students have Plus Two (%) > 90, display their Name and Plus Two (%) sorted descending.
 * - Fallback Rule: If NO student exceeds 90%, automatically display the Top 5 students with highest Plus Two (%) sorted descending.
 * - Lowest Performers: Display students with lowest Plus Two (%) in ascending order (bottom 5).
 */
export function computePlusTwoAnalysis(students: StudentRecord[], lowestLimit = 5): PlusTwoAnalysis {
  const withPlusTwo = students.filter(
    (s): s is StudentRecord & { plusTwoPercent: number } =>
      typeof s.plusTwoPercent === 'number' && !Number.isNaN(s.plusTwoPercent)
  );

  if (withPlusTwo.length === 0) {
    return {
      highPerformers: [],
      isFallbackTop5: false,
      lowestPerformers: [],
    };
  }

  const sortedDesc = [...withPlusTwo].sort((a, b) => {
    if (b.plusTwoPercent !== a.plusTwoPercent) {
      return b.plusTwoPercent - a.plusTwoPercent;
    }
    return (b.totalMarks ?? 0) - (a.totalMarks ?? 0);
  });

  const above90 = sortedDesc.filter((s) => s.plusTwoPercent > 90);
  const isFallbackTop5 = above90.length === 0;
  const highPerformers = isFallbackTop5 ? sortedDesc.slice(0, 5) : above90;

  const sortedAsc = [...withPlusTwo].sort((a, b) => {
    if (a.plusTwoPercent !== b.plusTwoPercent) {
      return a.plusTwoPercent - b.plusTwoPercent;
    }
    return (a.totalMarks ?? 0) - (b.totalMarks ?? 0);
  });

  return {
    highPerformers,
    isFallbackTop5,
    lowestPerformers: sortedAsc.slice(0, lowestLimit),
  };
}

/**
 * 2. PCM Total Marks Analysis (Physics + Chemistry + Maths):
 * - Top 7 students with highest Total Marks in descending order.
 * - Students with lowest Total Marks in ascending order (bottom 5).
 */
export function computePcmTotalAnalysis(students: StudentRecord[], lowestLimit = 5): PcmTotalAnalysis {
  const withPcm = students.filter(
    (s): s is StudentRecord & { totalMarks: number } =>
      typeof s.totalMarks === 'number' && !Number.isNaN(s.totalMarks)
  );

  if (withPcm.length === 0) {
    return { top7Scorers: [], lowestScorers: [] };
  }

  const sortedDesc = [...withPcm].sort((a, b) => {
    if (b.totalMarks !== a.totalMarks) {
      return b.totalMarks - a.totalMarks;
    }
    return (b.plusTwoPercent ?? 0) - (a.plusTwoPercent ?? 0);
  });

  const sortedAsc = [...withPcm].sort((a, b) => {
    if (a.totalMarks !== b.totalMarks) {
      return a.totalMarks - b.totalMarks;
    }
    return (a.plusTwoPercent ?? 0) - (b.plusTwoPercent ?? 0);
  });

  return {
    top7Scorers: sortedDesc.slice(0, 7),
    lowestScorers: sortedAsc.slice(0, lowestLimit),
  };
}

/**
 * 3. Top KEAM Ranks:
 * - Sorted by KEAM Rank in ascending order (best rank first).
 */
export function computeTopKeamRanks(students: StudentRecord[], limit = 7): StudentRecord[] {
  return [...students]
    .filter((s) => typeof s.keamRank === 'number' && s.keamRank > 0)
    .sort((a, b) => {
      const rankA = a.keamRank ?? Number.MAX_SAFE_INTEGER;
      const rankB = b.keamRank ?? Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return (b.keamScore ?? 0) - (a.keamScore ?? 0);
    })
    .slice(0, limit);
}

/**
 * Full Department Data Analytics Engine
 */
export function computeDepartmentAnalytics(students: StudentRecord[]): DepartmentAnalyticsReport {
  const totalStudents = students.length;
  const regularCount = students.filter((s) => s.listType === 'REGULAR').length;
  const wlCount = students.filter((s) => s.listType === 'WL').length;

  const regularRatioPercent = totalStudents > 0 ? Number(((regularCount / totalStudents) * 100).toFixed(1)) : 0;
  const wlRatioPercent = totalStudents > 0 ? Number(((wlCount / totalStudents) * 100).toFixed(1)) : 0;

  const withPcm = students.filter((s) => typeof s.totalMarks === 'number');
  const withPlusTwo = students.filter((s) => typeof s.plusTwoPercent === 'number');
  const withKeamScore = students.filter((s) => typeof s.keamScore === 'number');

  const academicEnteredCount = students.filter(
    (s) =>
      s.totalMarks !== null ||
      s.plusTwoPercent !== null ||
      s.keamRank !== null ||
      s.board !== '' ||
      s.whatsappNo.trim() !== ''
  ).length;
  const academicVacantCount = totalStudents - academicEnteredCount;

  const avgPcmMarks =
    withPcm.length > 0
      ? Number((withPcm.reduce((acc, s) => acc + (s.totalMarks ?? 0), 0) / withPcm.length).toFixed(1))
      : 0;

  const avgPlusTwoPercent =
    withPlusTwo.length > 0
      ? Number(
          (withPlusTwo.reduce((acc, s) => acc + (s.plusTwoPercent ?? 0), 0) / withPlusTwo.length).toFixed(2)
        )
      : 0;

  const avgKeamScore =
    withKeamScore.length > 0
      ? Number(
          (withKeamScore.reduce((acc, s) => acc + (s.keamScore ?? 0), 0) / withKeamScore.length).toFixed(1)
        )
      : 0;

  const topKeamRanks = computeTopKeamRanks(students, 7);
  const bestKeamRank = topKeamRanks.length > 0 ? topKeamRanks[0].keamRank : null;

  const plusTwoAnalysis = computePlusTwoAnalysis(students, 5);
  const pcmAnalysis = computePcmTotalAnalysis(students, 5);

  const managementStudents = students.filter((s) => s.category === 'Management');
  const nriStudents = students.filter((s) => s.category === 'NRI');
  const meritStudents = students.filter((s) => s.category === 'Merit');

  const bars: CategoryComparisonItem[] = [
    {
      category: 'Management',
      count: managementStudents.length,
      regularCount: managementStudents.filter((s) => s.listType === 'REGULAR').length,
      wlCount: managementStudents.filter((s) => s.listType === 'WL').length,
      students: managementStudents,
    },
    {
      category: 'NRI',
      count: nriStudents.length,
      regularCount: nriStudents.filter((s) => s.listType === 'REGULAR').length,
      wlCount: nriStudents.filter((s) => s.listType === 'WL').length,
      students: nriStudents,
    },
  ];

  const boards: { key: BoardType; label: string }[] = [
    { key: 'CBSE', label: 'CBSE' },
    { key: 'State', label: 'State' },
    { key: 'ICSE', label: 'ICSE' },
    { key: 'Other', label: 'Other' },
    { key: '', label: 'Vacant / Pending' },
  ];
  const boardDistribution: BoardDistributionItem[] = boards.map((b) => {
    const count = students.filter((s) => s.board === b.key).length;
    return {
      board: b.label,
      count,
      percentage: totalStudents > 0 ? Number(((count / totalStudents) * 100).toFixed(1)) : 0,
    };
  });

  const keamScoreDistribution: KeamDistributionBucket[] = [
    { range: '500–600', count: withKeamScore.filter((s) => (s.keamScore ?? 0) >= 500).length },
    {
      range: '450–499',
      count: withKeamScore.filter((s) => (s.keamScore ?? 0) >= 450 && (s.keamScore ?? 0) < 500).length,
    },
    {
      range: '400–449',
      count: withKeamScore.filter((s) => (s.keamScore ?? 0) >= 400 && (s.keamScore ?? 0) < 450).length,
    },
    {
      range: '350–399',
      count: withKeamScore.filter((s) => (s.keamScore ?? 0) >= 350 && (s.keamScore ?? 0) < 400).length,
    },
    { range: '< 350', count: withKeamScore.filter((s) => (s.keamScore ?? 0) < 350).length },
  ];

  return {
    totalStudents,
    regularCount,
    wlCount,
    regularRatioPercent,
    wlRatioPercent,
    academicEnteredCount,
    academicVacantCount,
    avgPcmMarks,
    avgPlusTwoPercent,
    avgKeamScore,
    bestKeamRank,
    plusTwoAnalysis,
    pcmAnalysis,
    topKeamRanks,
    categoryComparison: {
      managementCount: managementStudents.length,
      nriCount: nriStudents.length,
      meritCount: meritStudents.length,
      totalManagementAndNri: managementStudents.length + nriStudents.length,
      bars,
    },
    boardDistribution,
    keamScoreDistribution,
  };
}

/**
 * Cross-department category matrix (Management vs NRI across all 7 branches)
 */
export function computeCrossDepartmentCategoryData(students: StudentRecord[]): CrossDepartmentCategoryRow[] {
  return DEPARTMENTS.map((dept) => {
    const deptStudents = students.filter((s) => s.department === dept.code);
    const Management = deptStudents.filter((s) => s.category === 'Management').length;
    const NRI = deptStudents.filter((s) => s.category === 'NRI').length;
    const Merit = deptStudents.filter((s) => s.category === 'Merit').length;
    return {
      department: dept.code,
      Management,
      NRI,
      Merit,
      totalMgmtNri: Management + NRI,
    };
  });
}

/**
 * Dedicated Waiting List (WL) Tracker data across all 7 branches
 */
export function computeWaitingListTrackerData(students: StudentRecord[]): CrossDepartmentWaitingListRow[] {
  return DEPARTMENTS.map((dept) => {
    const deptStudents = students.filter((s) => s.department === dept.code);
    const wlStudents = deptStudents.filter((s) => s.listType === 'WL');
    const regularCount = deptStudents.filter((s) => s.listType === 'REGULAR').length;
    return {
      department: dept.code,
      departmentName: dept.name,
      wlCount: wlStudents.length,
      regularCount,
      students: wlStudents,
    };
  });
}

/**
 * Filters students for a specific department and optional listType
 */
export function filterStudentsByBranch(
  students: StudentRecord[],
  department: DepartmentCode,
  listType?: 'REGULAR' | 'WL'
): StudentRecord[] {
  return students.filter(
    (s) => s.department === department && (listType ? s.listType === listType : true)
  );
}

/**
 * Filters students by category for drill-down modals
 */
export function filterStudentsByCategory(
  students: StudentRecord[],
  category: AdmissionCategory,
  department?: DepartmentCode
): StudentRecord[] {
  return students.filter(
    (s) => s.category === category && (department ? s.department === department : true)
  );
}
