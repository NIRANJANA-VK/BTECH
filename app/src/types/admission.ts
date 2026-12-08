export type DepartmentCode = 'CSE' | 'CSDS' | 'CSBS' | 'CE' | 'MECH' | 'EC' | 'EEE';

export type PortalId = 'ADMISSION' | DepartmentCode | 'DASHBOARD';

export type ListType = 'REGULAR' | 'WL';

export type AdmissionCategory = 'Merit' | 'Management' | 'NRI';

export type BoardType = '' | 'CBSE' | 'State' | 'ICSE' | 'Other';

export interface DepartmentMeta {
  code: DepartmentCode;
  name: string;
  shortName: string;
  sanctionedIntake: number;
}

export const DEPARTMENTS: DepartmentMeta[] = [
  { code: 'CSE', name: 'Computer Science & Engineering', shortName: 'Comp. Science (CSE)', sanctionedIntake: 180 },
  { code: 'CSDS', name: 'Computer Science & Data Science', shortName: 'Data Science (CSDS)', sanctionedIntake: 120 },
  { code: 'CSBS', name: 'Computer Science & Business Systems', shortName: 'Business Sys (CSBS)', sanctionedIntake: 60 },
  { code: 'CE', name: 'Civil Engineering', shortName: 'Civil Engg (CE)', sanctionedIntake: 60 },
  { code: 'MECH', name: 'Mechanical Engineering', shortName: 'Mechanical (MECH)', sanctionedIntake: 120 },
  { code: 'EC', name: 'Electronics & Communication Engineering', shortName: 'Electronics (EC)', sanctionedIntake: 120 },
  { code: 'EEE', name: 'Electrical & Electronics Engineering', shortName: 'Electrical (EEE)', sanctionedIntake: 60 },
];

export const ALL_PORTALS: { id: PortalId; label: string; roleDescription: string }[] = [
  { id: 'ADMISSION', label: 'ADMISSION', roleDescription: 'Central Admission Data Entry (7 Branches × Regular & WL)' },
  { id: 'CSE', label: 'CSE', roleDescription: 'Computer Science & Engineering Admin Portal' },
  { id: 'CSDS', label: 'CSDS', roleDescription: 'Computer Science & Data Science Admin Portal' },
  { id: 'CSBS', label: 'CSBS', roleDescription: 'Computer Science & Business Systems Admin Portal' },
  { id: 'CE', label: 'CE', roleDescription: 'Civil Engineering Admin Portal' },
  { id: 'MECH', label: 'MECH', roleDescription: 'Mechanical Engineering Admin Portal' },
  { id: 'EC', label: 'EC', roleDescription: 'Electronics & Communication Admin Portal' },
  { id: 'EEE', label: 'EEE', roleDescription: 'Electrical & Electronics Admin Portal' },
  { id: 'DASHBOARD', label: 'DASHBOARD', roleDescription: 'Super Admin Command Center & Cross-Branch Analytics' },
];

export interface PortalCredential {
  portalId: PortalId;
  username: string;
  passwordHash: string;
  lastChangedAt: string;
}

export interface StudentRecord {
  id: string;
  institutionId: string;
  sessionYear: string;
  department: DepartmentCode;
  listType: ListType;
  // Auto-synced fields from ADMISSION portal:
  name: string;
  phone: string;
  category: AdmissionCategory;
  // Department-editable fields (Vacant / null / '' until entered by respective Department Admin):
  whatsappNo: string;
  board: BoardType;
  physicsMarks: number | null;
  chemistryMarks: number | null;
  mathsMarks: number | null;
  totalMarks: number | null;
  isTotalManualOverride?: boolean;
  plusTwoPercent: number | null;
  keamScore: number | null;
  keamRank: number | null;
  remarks: string;
  updatedAt: string;
}

export interface AdminMessage {
  id: string;
  institutionId: string;
  senderPortal: PortalId;
  recipientPortal: PortalId | 'ALL';
  subject: string;
  body: string;
  createdAt: string;
  readBy: PortalId[];
  priority: 'Normal' | 'Urgent';
}

export interface ArchivedSession {
  id: string;
  institutionId: string;
  sessionYear: string;
  archivedAt: string;
  archivedBy: PortalId;
  notes: string;
  students: StudentRecord[];
}

export interface InstitutionWorkspace {
  id: string;
  collegeName: string;
  collegeCode: string;
  city: string;
  activeSessionYear: string;
  createdAt: string;
  credentials: Record<PortalId, PortalCredential>;
}
