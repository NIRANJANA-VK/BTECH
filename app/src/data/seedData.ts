import {
  ALL_PORTALS,
  AdminMessage,
  AdmissionCategory,
  ArchivedSession,
  BoardType,
  DepartmentCode,
  InstitutionWorkspace,
  PortalCredential,
  PortalId,
  StudentRecord,
} from '../types/admission';

/**
 * Deterministic password hash helper for frontend verification before Supabase RPC binding.
 */
export function hashPassword(rawPassword: string): string {
  const trimmed = rawPassword.trim();
  let h = 2166136261;
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `sha256_sim_${(h >>> 0).toString(16)}_${trimmed.length}`;
}

export function verifyPassword(rawPassword: string, storedHash: string): boolean {
  return hashPassword(rawPassword) === storedHash;
}

export function buildDefaultCredentials(defaultPassword = 'Admin@2026'): Record<PortalId, PortalCredential> {
  const now = '2026-05-01T08:30:00Z';
  const creds = {} as Record<PortalId, PortalCredential>;
  for (const p of ALL_PORTALS) {
    creds[p.id] = {
      portalId: p.id,
      username: `${p.id.toLowerCase()}_admin`,
      passwordHash: hashPassword(defaultPassword),
      lastChangedAt: now,
    };
  }
  return creds;
}

export const INITIAL_INSTITUTIONS: InstitutionWorkspace[] = [
  {
    id: 'inst-cet-tvm',
    collegeName: 'Mar Athanasius & CET Institute of Engineering',
    collegeCode: 'MACET-KRL',
    city: 'Thiruvananthapuram, Kerala',
    activeSessionYear: '2026-27',
    createdAt: '2026-04-15T09:00:00Z',
    credentials: buildDefaultCredentials('Admin@2026'),
  },
  {
    id: 'inst-mec-koc',
    collegeName: 'Cochin Academy of Technology & Science',
    collegeCode: 'CATS-COK',
    city: 'Kochi, Kerala',
    activeSessionYear: '2026-27',
    createdAt: '2026-04-18T10:00:00Z',
    credentials: buildDefaultCredentials('Admin@2026'),
  },
];

interface SeedStudentTemplate {
  name: string;
  department: DepartmentCode;
  listType: 'REGULAR' | 'WL';
  category: AdmissionCategory;
  board: Exclude<BoardType, ''>;
  physics: number;
  chemistry: number;
  maths: number;
  plusTwoPercent: number;
  keamScore: number;
  keamRank: number;
  remarks: string;
}

export const SEED_TEMPLATES: SeedStudentTemplate[] = [
  // ================= CSE (Regular & WL) =================
  { name: 'Aditi Krishnan Nair', department: 'CSE', listType: 'REGULAR', category: 'Merit', board: 'CBSE', physics: 98, chemistry: 96, maths: 99, plusTwoPercent: 97.8, keamScore: 574, keamRank: 184, remarks: 'State Olympiad Medalist · Merit Quota' },
  { name: 'Rohan Varghese Mathew', department: 'CSE', listType: 'REGULAR', category: 'Management', board: 'ICSE', physics: 95, chemistry: 94, maths: 97, plusTwoPercent: 95.4, keamScore: 548, keamRank: 412, remarks: 'Documents verified · Fee 1st installment paid' },
  { name: 'Nandana S. Menon', department: 'CSE', listType: 'REGULAR', category: 'Management', board: 'State', physics: 94, chemistry: 92, maths: 96, plusTwoPercent: 94.1, keamScore: 532, keamRank: 645, remarks: 'Merit-cum-Management Scholarship' },
  { name: 'Aarav Jayakumar', department: 'CSE', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 91, chemistry: 89, maths: 94, plusTwoPercent: 91.6, keamScore: 495, keamRank: 1480, remarks: 'NRI Sponsor: UAE Embassy attested' },
  { name: 'Meenakshi Pillai', department: 'CSE', listType: 'REGULAR', category: 'Merit', board: 'State', physics: 93, chemistry: 95, maths: 95, plusTwoPercent: 94.5, keamScore: 541, keamRank: 510, remarks: 'Original TC submitted' },
  { name: 'Siddharth R. Kurup', department: 'CSE', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 89, chemistry: 87, maths: 92, plusTwoPercent: 89.4, keamScore: 482, keamRank: 1890, remarks: 'Hostel allocation requested' },
  { name: 'Fathima Zahra K.', department: 'CSE', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 92, chemistry: 90, maths: 93, plusTwoPercent: 91.8, keamScore: 504, keamRank: 1210, remarks: 'NRI Quota · Dubai CBSE Centre' },
  { name: 'Devika Unnikrishnan', department: 'CSE', listType: 'REGULAR', category: 'Management', board: 'State', physics: 86, chemistry: 84, maths: 88, plusTwoPercent: 86.2, keamScore: 455, keamRank: 2740, remarks: 'All certificates verified' },
  { name: 'Gautham S. Panicker', department: 'CSE', listType: 'REGULAR', category: 'NRI', board: 'ICSE', physics: 84, chemistry: 81, maths: 85, plusTwoPercent: 83.5, keamScore: 428, keamRank: 3890, remarks: 'NRI Sponsorship verified' },
  { name: 'Vishnu Prasad M.', department: 'CSE', listType: 'WL', category: 'Management', board: 'State', physics: 87, chemistry: 85, maths: 89, plusTwoPercent: 87.1, keamScore: 462, keamRank: 2410, remarks: 'WL #1 · Priority upgrade candidate' },
  { name: 'Ananya Thomas', department: 'CSE', listType: 'WL', category: 'NRI', board: 'CBSE', physics: 82, chemistry: 80, maths: 84, plusTwoPercent: 82.0, keamScore: 412, keamRank: 4520, remarks: 'WL #2 · NRI reserve seat' },
  { name: 'Harikrishnan B.', department: 'CSE', listType: 'WL', category: 'Management', board: 'State', physics: 79, chemistry: 78, maths: 81, plusTwoPercent: 79.4, keamScore: 394, keamRank: 5640, remarks: 'WL #3 · Also opted CSDS' },

  // ================= CSDS (Regular & WL) =================
  { name: 'Pranav Gopalakrishnan', department: 'CSDS', listType: 'REGULAR', category: 'Merit', board: 'CBSE', physics: 96, chemistry: 94, maths: 98, plusTwoPercent: 96.2, keamScore: 558, keamRank: 310, remarks: 'Python & Statistics distinction' },
  { name: 'Sreelakshmi Warrier', department: 'CSDS', listType: 'REGULAR', category: 'Management', board: 'State', physics: 93, chemistry: 91, maths: 95, plusTwoPercent: 93.1, keamScore: 521, keamRank: 840, remarks: 'Verified · Full tuition cleared' },
  { name: 'Nikhil Cherian', department: 'CSDS', listType: 'REGULAR', category: 'NRI', board: 'ICSE', physics: 90, chemistry: 88, maths: 93, plusTwoPercent: 90.5, keamScore: 488, keamRank: 1640, remarks: 'NRI Qatar Sponsor verified' },
  { name: 'Keerthana Rajeev', department: 'CSDS', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 91, chemistry: 89, maths: 92, plusTwoPercent: 90.8, keamScore: 492, keamRank: 1520, remarks: 'Data Science aptitude rank 4' },
  { name: 'Abhinav Mohan', department: 'CSDS', listType: 'REGULAR', category: 'Management', board: 'State', physics: 87, chemistry: 85, maths: 90, plusTwoPercent: 87.4, keamScore: 465, keamRank: 2310, remarks: 'Fee receipt #DS-204' },
  { name: 'Zoya Abdul Rahim', department: 'CSDS', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 88, chemistry: 86, maths: 89, plusTwoPercent: 87.9, keamScore: 470, keamRank: 2150, remarks: 'NRI Seat Confirmed' },
  { name: 'Rishi Nambiar', department: 'CSDS', listType: 'REGULAR', category: 'Merit', board: 'CBSE', physics: 94, chemistry: 91, maths: 96, plusTwoPercent: 93.8, keamScore: 530, keamRank: 690, remarks: 'KEAM Round 1 allotment' },
  { name: 'Ashwin K. Nair', department: 'CSDS', listType: 'WL', category: 'Management', board: 'State', physics: 83, chemistry: 81, maths: 85, plusTwoPercent: 83.2, keamScore: 422, keamRank: 4120, remarks: 'WL #1 · Waiting for sliding' },
  { name: 'Diya Mary George', department: 'CSDS', listType: 'WL', category: 'NRI', board: 'ICSE', physics: 80, chemistry: 79, maths: 82, plusTwoPercent: 80.5, keamScore: 401, keamRank: 5110, remarks: 'WL #2 · NRI Waiting list' },

  // ================= CSBS (Regular & WL) =================
  { name: 'Malavika S. Thampi', department: 'CSBS', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 94, chemistry: 92, maths: 95, plusTwoPercent: 93.6, keamScore: 524, keamRank: 780, remarks: 'Top CSBS Entrance Scorer' },
  { name: 'Joel Kuriakose', department: 'CSBS', listType: 'REGULAR', category: 'NRI', board: 'ICSE', physics: 91, chemistry: 88, maths: 92, plusTwoPercent: 90.4, keamScore: 486, keamRank: 1690, remarks: 'NRI Kuwait documentation complete' },
  { name: 'Aparna Jayasankar', department: 'CSBS', listType: 'REGULAR', category: 'Merit', board: 'State', physics: 92, chemistry: 90, maths: 94, plusTwoPercent: 92.1, keamScore: 510, keamRank: 1050, remarks: 'State Merit Quota' },
  { name: 'Kiran S. Kumar', department: 'CSBS', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 86, chemistry: 84, maths: 88, plusTwoPercent: 86.0, keamScore: 451, keamRank: 2890, remarks: 'Documents verified' },
  { name: 'Sneha R. Shenoy', department: 'CSBS', listType: 'REGULAR', category: 'Management', board: 'State', physics: 88, chemistry: 86, maths: 89, plusTwoPercent: 87.8, keamScore: 468, keamRank: 2210, remarks: 'Day scholar' },
  { name: 'Neeraj V. Menon', department: 'CSBS', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 84, chemistry: 82, maths: 86, plusTwoPercent: 84.1, keamScore: 432, keamRank: 3680, remarks: 'NRI Allotment Letter issued' },
  { name: 'Rahul Dev P.', department: 'CSBS', listType: 'WL', category: 'Management', board: 'State', physics: 78, chemistry: 76, maths: 80, plusTwoPercent: 78.2, keamScore: 382, keamRank: 6320, remarks: 'WL #1 · Pending seat vacancy' },

  // ================= CE (Regular & WL) =================
  { name: 'Arjun Madhav', department: 'CE', listType: 'REGULAR', category: 'Merit', board: 'State', physics: 89, chemistry: 88, maths: 90, plusTwoPercent: 89.2, keamScore: 478, keamRank: 1980, remarks: 'Civil Dept Topper · CAD certified' },
  { name: 'Lakshmi Priya N.', department: 'CE', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 88, chemistry: 86, maths: 89, plusTwoPercent: 87.8, keamScore: 464, keamRank: 2340, remarks: 'Management Seat Confirmed' },
  { name: 'Mohammed Farhan', department: 'CE', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 86, chemistry: 85, maths: 88, plusTwoPercent: 86.5, keamScore: 452, keamRank: 2810, remarks: 'NRI Oman Sponsor' },
  { name: 'Gayathri S. Nair', department: 'CE', listType: 'REGULAR', category: 'Management', board: 'State', physics: 85, chemistry: 83, maths: 87, plusTwoPercent: 85.1, keamScore: 441, keamRank: 3250, remarks: 'Verified' },
  { name: 'Vivek Chandran', department: 'CE', listType: 'REGULAR', category: 'Merit', board: 'ICSE', physics: 84, chemistry: 82, maths: 86, plusTwoPercent: 84.0, keamScore: 430, keamRank: 3740, remarks: 'KEAM Allotment' },
  { name: 'Sooraj K. Pillai', department: 'CE', listType: 'REGULAR', category: 'Management', board: 'State', physics: 81, chemistry: 79, maths: 83, plusTwoPercent: 81.2, keamScore: 405, keamRank: 4890, remarks: 'Hostel opted' },
  { name: 'Anjali R. Das', department: 'CE', listType: 'WL', category: 'Management', board: 'State', physics: 77, chemistry: 75, maths: 79, plusTwoPercent: 77.1, keamScore: 372, keamRank: 6890, remarks: 'WL #1 · Civil waiting list' },
  { name: 'Bharath Raj', department: 'CE', listType: 'WL', category: 'NRI', board: 'CBSE', physics: 75, chemistry: 74, maths: 77, plusTwoPercent: 75.4, keamScore: 358, keamRank: 7650, remarks: 'WL #2 · NRI reserve' },

  // ================= MECH (Regular & WL) =================
  { name: 'Karthik Subramanian', department: 'MECH', listType: 'REGULAR', category: 'Merit', board: 'CBSE', physics: 95, chemistry: 91, maths: 97, plusTwoPercent: 94.4, keamScore: 536, keamRank: 590, remarks: 'Robotics Nationals finalist' },
  { name: 'Sandeep V. Nambiar', department: 'MECH', listType: 'REGULAR', category: 'Management', board: 'State', physics: 92, chemistry: 89, maths: 94, plusTwoPercent: 91.7, keamScore: 502, keamRank: 1260, remarks: 'SAE Aero club applicant' },
  { name: 'Nihal Ahmed K.', department: 'MECH', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 89, chemistry: 87, maths: 91, plusTwoPercent: 89.1, keamScore: 476, keamRank: 2040, remarks: 'NRI Saudi Arabia Sponsor' },
  { name: 'Akshay R. Menon', department: 'MECH', listType: 'REGULAR', category: 'Management', board: 'ICSE', physics: 88, chemistry: 85, maths: 90, plusTwoPercent: 87.7, keamScore: 461, keamRank: 2460, remarks: 'Fee cleared' },
  { name: 'Dheeraj K. Verma', department: 'MECH', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 85, chemistry: 83, maths: 87, plusTwoPercent: 85.0, keamScore: 438, keamRank: 3410, remarks: 'Physical fitness verified' },
  { name: 'Basil Poulose', department: 'MECH', listType: 'REGULAR', category: 'NRI', board: 'State', physics: 83, chemistry: 80, maths: 85, plusTwoPercent: 82.8, keamScore: 419, keamRank: 4290, remarks: 'NRI Quota approved' },
  { name: 'Midhun S. Raj', department: 'MECH', listType: 'REGULAR', category: 'Merit', board: 'State', physics: 91, chemistry: 88, maths: 93, plusTwoPercent: 90.8, keamScore: 494, keamRank: 1490, remarks: 'Government Merit' },
  { name: 'Jithin M. Jose', department: 'MECH', listType: 'WL', category: 'Management', board: 'State', physics: 79, chemistry: 77, maths: 81, plusTwoPercent: 79.0, keamScore: 389, keamRank: 5910, remarks: 'WL #1 · Mechanical WL' },
  { name: 'Sachin P. Kumar', department: 'MECH', listType: 'WL', category: 'Management', board: 'CBSE', physics: 76, chemistry: 74, maths: 78, plusTwoPercent: 76.1, keamScore: 365, keamRank: 7210, remarks: 'WL #2' },

  // ================= EC (Regular & WL) =================
  { name: 'Pavithra S. Iyer', department: 'EC', listType: 'REGULAR', category: 'Merit', board: 'CBSE', physics: 97, chemistry: 94, maths: 98, plusTwoPercent: 96.4, keamScore: 562, keamRank: 265, remarks: 'VLSI Scholarship Awardee' },
  { name: 'Ashish V. George', department: 'EC', listType: 'REGULAR', category: 'Management', board: 'ICSE', physics: 93, chemistry: 91, maths: 95, plusTwoPercent: 93.0, keamScore: 518, keamRank: 890, remarks: 'Verified · Full documents submitted' },
  { name: 'Swathi Krishna', department: 'EC', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 91, chemistry: 89, maths: 93, plusTwoPercent: 91.2, keamScore: 496, keamRank: 1420, remarks: 'NRI Abu Dhabi Sponsor' },
  { name: 'Rohit S. Ninan', department: 'EC', listType: 'REGULAR', category: 'Management', board: 'State', physics: 89, chemistry: 87, maths: 91, plusTwoPercent: 89.0, keamScore: 474, keamRank: 2090, remarks: 'Management Round 1' },
  { name: 'Amrutha K. Nair', department: 'EC', listType: 'REGULAR', category: 'Management', board: 'State', physics: 87, chemistry: 85, maths: 88, plusTwoPercent: 86.7, keamScore: 456, keamRank: 2690, remarks: 'Verified' },
  { name: 'Rehan Siddiqui', department: 'EC', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 85, chemistry: 83, maths: 87, plusTwoPercent: 85.1, keamScore: 440, keamRank: 3320, remarks: 'NRI Quota' },
  { name: 'Tejaswini R.', department: 'EC', listType: 'REGULAR', category: 'Merit', board: 'State', physics: 92, chemistry: 90, maths: 94, plusTwoPercent: 92.0, keamScore: 508, keamRank: 1110, remarks: 'State Merit' },
  { name: 'Gokul Nath P.', department: 'EC', listType: 'WL', category: 'Management', board: 'State', physics: 81, chemistry: 79, maths: 83, plusTwoPercent: 81.0, keamScore: 404, keamRank: 4950, remarks: 'WL #1 · Electronics WL' },
  { name: 'Neha Elizabeth', department: 'EC', listType: 'WL', category: 'NRI', board: 'ICSE', physics: 78, chemistry: 77, maths: 80, plusTwoPercent: 78.4, keamScore: 384, keamRank: 6180, remarks: 'WL #2 · NRI waiting list' },

  // ================= EEE (Regular & WL) =================
  { name: 'Surya Narayanan', department: 'EEE', listType: 'REGULAR', category: 'Merit', board: 'State', physics: 94, chemistry: 92, maths: 96, plusTwoPercent: 94.1, keamScore: 531, keamRank: 670, remarks: 'Power Systems scholarship' },
  { name: 'Divya S. Kurian', department: 'EEE', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 91, chemistry: 89, maths: 93, plusTwoPercent: 91.0, keamScore: 493, keamRank: 1510, remarks: 'Management allotment' },
  { name: 'Albin Mathew', department: 'EEE', listType: 'REGULAR', category: 'NRI', board: 'CBSE', physics: 88, chemistry: 86, maths: 90, plusTwoPercent: 88.0, keamScore: 467, keamRank: 2240, remarks: 'NRI Bahrain Sponsor' },
  { name: 'Parvathy M. Menon', department: 'EEE', listType: 'REGULAR', category: 'Management', board: 'State', physics: 86, chemistry: 84, maths: 88, plusTwoPercent: 86.1, keamScore: 450, keamRank: 2940, remarks: 'Certificates verified' },
  { name: 'Yadhukrishnan V.', department: 'EEE', listType: 'REGULAR', category: 'Merit', board: 'ICSE', physics: 89, chemistry: 87, maths: 91, plusTwoPercent: 89.2, keamScore: 477, keamRank: 2010, remarks: 'KEAM Merit' },
  { name: 'Shreya R. Kamath', department: 'EEE', listType: 'REGULAR', category: 'Management', board: 'CBSE', physics: 84, chemistry: 82, maths: 85, plusTwoPercent: 83.7, keamScore: 429, keamRank: 3810, remarks: 'Fee paid' },
  { name: 'Sarath Chandran', department: 'EEE', listType: 'WL', category: 'Management', board: 'State', physics: 77, chemistry: 76, maths: 79, plusTwoPercent: 77.4, keamScore: 375, keamRank: 6710, remarks: 'WL #1 · EEE Waiting List' },
];

/**
 * Generates initial students for an institution.
 * By default (keepAcademicFieldsVacant = true), ONLY Sl. No, Name of Student, Phone Number,
 * and Admission Category (Merit/Management/NRI + Regular/WL) are auto-filled from ADMISSION.
 * All department columns (WhatsApp No, Board, Physics, Chemistry, Maths, Total Marks, Plus Two %,
 * KEAM Score, KEAM Rank, Remarks) remain VACANT until the respective Department Admin logs in and enters them.
 */
export function generateSeedStudentsForInstitution(
  institutionId: string,
  sessionYear = '2026-27',
  keepAcademicFieldsVacant = true
): StudentRecord[] {
  return SEED_TEMPLATES.map((tpl, idx) => {
    const phoneNum = `9847${String(102340 + idx * 137).slice(0, 6)}`;
    const formattedPhone = `+91 ${phoneNum.slice(0, 5)} ${phoneNum.slice(5)}`;
    const totalMarks = tpl.physics + tpl.chemistry + tpl.maths;

    if (keepAcademicFieldsVacant) {
      return {
        id: `${institutionId}-stu-${idx + 1}`,
        institutionId,
        sessionYear,
        department: tpl.department,
        listType: tpl.listType,
        name: tpl.name,
        phone: formattedPhone,
        category: tpl.category,
        whatsappNo: '',
        board: '',
        physicsMarks: null,
        chemistryMarks: null,
        mathsMarks: null,
        totalMarks: null,
        isTotalManualOverride: false,
        plusTwoPercent: null,
        keamScore: null,
        keamRank: null,
        remarks: '',
        updatedAt: '2026-05-12T11:20:00Z',
      };
    }

    return {
      id: `${institutionId}-stu-${idx + 1}`,
      institutionId,
      sessionYear,
      department: tpl.department,
      listType: tpl.listType,
      name: tpl.name,
      phone: formattedPhone,
      category: tpl.category,
      whatsappNo: formattedPhone,
      board: tpl.board,
      physicsMarks: tpl.physics,
      chemistryMarks: tpl.chemistry,
      mathsMarks: tpl.maths,
      totalMarks,
      isTotalManualOverride: false,
      plusTwoPercent: tpl.plusTwoPercent,
      keamScore: tpl.keamScore,
      keamRank: tpl.keamRank,
      remarks: tpl.remarks,
      updatedAt: '2026-05-12T11:20:00Z',
    };
  });
}

/**
 * Helper allowing a logged-in Department Admin to fill sample academic scores for their branch with 1 click
 * or clear them back to vacant.
 */
export function fillSampleAcademicDataForDepartment(
  students: StudentRecord[],
  department: DepartmentCode
): StudentRecord[] {
  return students.map((stu) => {
    if (stu.department !== department) return stu;
    const tpl = SEED_TEMPLATES.find(
      (t) => t.department === department && t.name.toLowerCase() === stu.name.toLowerCase()
    );
    const physics = tpl ? tpl.physics : 88;
    const chemistry = tpl ? tpl.chemistry : 86;
    const maths = tpl ? tpl.maths : 90;
    return {
      ...stu,
      whatsappNo: stu.phone,
      board: tpl ? tpl.board : 'CBSE',
      physicsMarks: physics,
      chemistryMarks: chemistry,
      mathsMarks: maths,
      totalMarks: physics + chemistry + maths,
      isTotalManualOverride: false,
      plusTwoPercent: tpl ? tpl.plusTwoPercent : 88.4,
      keamScore: tpl ? tpl.keamScore : 465,
      keamRank: tpl ? tpl.keamRank : 2100,
      remarks: tpl ? tpl.remarks : 'Verified by Department Admin',
      updatedAt: new Date().toISOString(),
    };
  });
}

export function clearAcademicDataForDepartment(
  students: StudentRecord[],
  department: DepartmentCode
): StudentRecord[] {
  return students.map((stu) => {
    if (stu.department !== department) return stu;
    return {
      ...stu,
      whatsappNo: '',
      board: '',
      physicsMarks: null,
      chemistryMarks: null,
      mathsMarks: null,
      totalMarks: null,
      isTotalManualOverride: false,
      plusTwoPercent: null,
      keamScore: null,
      keamRank: null,
      remarks: '',
      updatedAt: new Date().toISOString(),
    };
  });
}

export function generateInitialMessages(institutionId: string): AdminMessage[] {
  return [
    {
      id: `${institutionId}-msg-1`,
      institutionId,
      senderPortal: 'DASHBOARD',
      recipientPortal: 'ALL',
      subject: 'Department Academic Entry Open for All 7 Branches (CSE, CSDS, CSBS, CE, MECH, EC, EEE)',
      body: 'Admission records (Sl. No, Student Name, Phone Number, and Merit/Management/NRI Category) have been synced from ADMISSION. Each Department Admin must log into their respective portal to enter WhatsApp No, Board, Physics, Chemistry, Maths, Plus Two (%), KEAM Score, KEAM Rank, and Remarks.',
      createdAt: '2026-05-14T09:15:00Z',
      readBy: ['DASHBOARD', 'ADMISSION'],
      priority: 'Urgent',
    },
    {
      id: `${institutionId}-msg-2`,
      institutionId,
      senderPortal: 'ADMISSION',
      recipientPortal: 'ALL',
      subject: 'Regular & Waiting List (WL) Rosters Synced Across All 7 Branches',
      body: 'All 7 department rosters (CSE, CSDS, CSBS, CE, MECH, EC, EEE) and their WL sub-tabs are synced. Academic mark columns are vacant awaiting respective Department Admin login and entry.',
      createdAt: '2026-05-14T10:05:00Z',
      readBy: ['ADMISSION', 'DASHBOARD'],
      priority: 'Normal',
    },
  ];
}

export function generateInitialArchives(institutionId: string): ArchivedSession[] {
  const sampleArchivedStudents = generateSeedStudentsForInstitution(
    institutionId,
    '2025-26',
    false
  ).slice(0, 18);
  return [
    {
      id: `${institutionId}-arch-2025-26`,
      institutionId,
      sessionYear: '2025-26',
      archivedAt: '2026-03-31T17:45:00Z',
      archivedBy: 'DASHBOARD',
      notes: 'Completed B.Tech 2025-26 Admission Cycle · Final AICTE & KTU Affiliation Snapshot',
      students: sampleArchivedStudents,
    },
  ];
}
