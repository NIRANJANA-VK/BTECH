import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePcmTotal,
  computePlusTwoAnalysis,
  computePcmTotalAnalysis,
  computeTopKeamRanks,
  computeDepartmentAnalytics,
  filterStudentsByBranch,
} from './analytics';
import { StudentRecord } from '../types/admission';

function makeMockStudent(overrides: Partial<StudentRecord> & { id: string; name: string }): StudentRecord {
  const physicsMarks = 'physicsMarks' in overrides ? overrides.physicsMarks! : 85;
  const chemistryMarks = 'chemistryMarks' in overrides ? overrides.chemistryMarks! : 85;
  const mathsMarks = 'mathsMarks' in overrides ? overrides.mathsMarks! : 85;
  const defaultTotal =
    physicsMarks !== null && chemistryMarks !== null && mathsMarks !== null
      ? physicsMarks + chemistryMarks + mathsMarks
      : null;

  return {
    id: overrides.id,
    institutionId: overrides.institutionId ?? 'inst-1',
    sessionYear: overrides.sessionYear ?? '2026-27',
    department: overrides.department ?? 'CSE',
    listType: overrides.listType ?? 'REGULAR',
    name: overrides.name,
    phone: overrides.phone ?? '9876543210',
    category: overrides.category ?? 'Merit',
    whatsappNo: overrides.whatsappNo ?? '',
    board: overrides.board ?? '',
    physicsMarks,
    chemistryMarks,
    mathsMarks,
    totalMarks: 'totalMarks' in overrides ? overrides.totalMarks! : defaultTotal,
    isTotalManualOverride: overrides.isTotalManualOverride ?? false,
    plusTwoPercent: 'plusTwoPercent' in overrides ? overrides.plusTwoPercent! : 88.5,
    keamScore: 'keamScore' in overrides ? overrides.keamScore! : 450,
    keamRank: 'keamRank' in overrides ? overrides.keamRank! : 1500,
    remarks: overrides.remarks ?? '',
    updatedAt: overrides.updatedAt ?? '2026-05-01T10:00:00Z',
  };
}

test('computePcmTotal returns null when all subject marks are vacant, and auto-sums when entered', () => {
  assert.equal(computePcmTotal(null, null, null, false), null);
  assert.equal(computePcmTotal(95, null, null, false), 95);
  assert.equal(computePcmTotal(95, 92, 98, false), 285);
  assert.equal(computePcmTotal(95, 92, 98, true, 290), 290);
});

test('computePlusTwoAnalysis ignores vacant (null) entries and returns > 90% in descending order', () => {
  const students: StudentRecord[] = [
    makeMockStudent({ id: '1', name: 'Aditi Nair', plusTwoPercent: 94.2 }),
    makeMockStudent({ id: '2', name: 'Rohan Menon', plusTwoPercent: 89.8 }),
    makeMockStudent({ id: '3', name: 'Meera Krishnan', plusTwoPercent: 97.6 }),
    makeMockStudent({ id: '4', name: 'Karthik V', plusTwoPercent: 78.4 }),
    makeMockStudent({ id: '5', name: 'Sidharth P', plusTwoPercent: 91.0 }),
    makeMockStudent({ id: '6', name: 'Vacant Student', plusTwoPercent: null }),
  ];

  const result = computePlusTwoAnalysis(students);
  assert.equal(result.isFallbackTop5, false);
  assert.equal(result.highPerformers.length, 3);
  assert.deepEqual(
    result.highPerformers.map((s) => s.name),
    ['Meera Krishnan', 'Aditi Nair', 'Sidharth P']
  );
  assert.equal(result.lowestPerformers[0].name, 'Karthik V');
  assert.equal(result.lowestPerformers[1].name, 'Rohan Menon');
});

test('computePlusTwoAnalysis triggers Top 5 fallback rule when NO student exceeds 90%', () => {
  const students: StudentRecord[] = [
    makeMockStudent({ id: '1', name: 'S1', plusTwoPercent: 88.0 }),
    makeMockStudent({ id: '2', name: 'S2', plusTwoPercent: 90.0 }),
    makeMockStudent({ id: '3', name: 'S3', plusTwoPercent: 84.5 }),
    makeMockStudent({ id: '4', name: 'S4', plusTwoPercent: 89.2 }),
    makeMockStudent({ id: '5', name: 'S5', plusTwoPercent: 86.1 }),
    makeMockStudent({ id: '6', name: 'S6', plusTwoPercent: 79.0 }),
    makeMockStudent({ id: '7', name: 'S7', plusTwoPercent: 82.3 }),
  ];

  const result = computePlusTwoAnalysis(students);
  assert.equal(result.isFallbackTop5, true);
  assert.equal(result.highPerformers.length, 5);
  assert.deepEqual(
    result.highPerformers.map((s) => s.name),
    ['S2', 'S4', 'S1', 'S5', 'S3']
  );
  assert.equal(result.lowestPerformers[0].name, 'S6');
});

test('computePcmTotalAnalysis returns Top 7 descending and lowest ascending among entered marks', () => {
  const totals = [240, 295, 210, 288, 275, 260, 299, 250, 230, 281];
  const students = totals.map((t, idx) =>
    makeMockStudent({ id: `s-${idx}`, name: `Student-${t}`, totalMarks: t })
  );

  const pcm = computePcmTotalAnalysis(students, 3);
  assert.equal(pcm.top7Scorers.length, 7);
  assert.deepEqual(
    pcm.top7Scorers.map((s) => s.totalMarks),
    [299, 295, 288, 281, 275, 260, 250]
  );
  assert.deepEqual(
    pcm.lowestScorers.map((s) => s.totalMarks),
    [210, 230, 240]
  );
});

test('computeTopKeamRanks sorts ascending by best (lowest numerical) rank first', () => {
  const students = [
    makeMockStudent({ id: '1', name: 'Rank 1200', keamRank: 1200, keamScore: 490 }),
    makeMockStudent({ id: '2', name: 'Rank 340', keamRank: 340, keamScore: 560 }),
    makeMockStudent({ id: '3', name: 'Rank 890', keamRank: 890, keamScore: 515 }),
    makeMockStudent({ id: '4', name: 'Vacant Rank', keamRank: null, keamScore: null }),
  ];

  const topRanks = computeTopKeamRanks(students);
  assert.deepEqual(
    topRanks.map((s) => s.keamRank),
    [340, 890, 1200]
  );
});

test('computeDepartmentAnalytics counts vacant vs entered academic records accurately', () => {
  const allStudents: StudentRecord[] = [
    makeMockStudent({
      id: '1',
      name: 'CSE Vacant',
      department: 'CSE',
      listType: 'REGULAR',
      category: 'Management',
      physicsMarks: null,
      chemistryMarks: null,
      mathsMarks: null,
      totalMarks: null,
      plusTwoPercent: null,
      keamScore: null,
      keamRank: null,
      board: '',
      whatsappNo: '',
    }),
    makeMockStudent({
      id: '2',
      name: 'CSE Filled',
      department: 'CSE',
      listType: 'WL',
      category: 'NRI',
    }),
  ];

  const cseAll = filterStudentsByBranch(allStudents, 'CSE');
  const report = computeDepartmentAnalytics(cseAll);
  assert.equal(report.totalStudents, 2);
  assert.equal(report.academicEnteredCount, 1);
  assert.equal(report.academicVacantCount, 1);
  assert.equal(report.categoryComparison.managementCount, 1);
  assert.equal(report.categoryComparison.nriCount, 1);
});
