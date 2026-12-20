import { supabase } from '../lib/supabaseClient';
import {
  ALL_PORTALS,
  AdminMessage,
  AdmissionCategory,
  ArchivedSession,
  BoardType,
  DepartmentCode,
  InstitutionWorkspace,
  ListType,
  PortalCredential,
  PortalId,
  StudentRecord,
} from '../types/admission';
import { generateSeedStudentsForInstitution } from '../data/seedData';

interface DbInstitutionRow {
  id: string;
  college_name: string;
  college_code: string;
  city: string;
  active_session_year: string;
  created_at: string;
}

interface DbPortalCredentialRow {
  id: string;
  institution_id: string;
  portal: PortalId;
  username: string;
  last_changed_at: string;
}

export interface DbStudentRow {
  id: string;
  institution_id: string;
  session_year: string;
  department: DepartmentCode;
  list_type: ListType;
  name: string;
  phone: string;
  category: AdmissionCategory;
  whatsapp_no: string;
  board: BoardType;
  physics_marks: number | string | null;
  chemistry_marks: number | string | null;
  maths_marks: number | string | null;
  total_marks: number | string | null;
  is_total_manual_override: boolean;
  plus_two_percent: number | string | null;
  keam_score: number | string | null;
  keam_rank: number | string | null;
  remarks: string;
  is_archived: boolean;
  updated_at: string;
}

export interface DbMessageRow {
  id: string;
  institution_id: string;
  sender_portal: PortalId;
  recipient_portal: string;
  subject: string;
  body: string;
  priority: 'Normal' | 'Urgent';
  read_by: string[];
  created_at: string;
}

export interface DbArchiveRow {
  id: string;
  institution_id: string;
  session_year: string;
  archived_by: PortalId;
  notes: string;
  student_snapshot: StudentRecord[];
  archived_at: string;
}

function toNullableNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}

export function mapStudentRow(row: DbStudentRow): StudentRecord {
  return {
    id: row.id,
    institutionId: row.institution_id,
    sessionYear: row.session_year,
    department: row.department,
    listType: row.list_type,
    name: row.name,
    phone: row.phone ?? '',
    category: row.category,
    whatsappNo: row.whatsapp_no ?? '',
    board: (row.board ?? '') as BoardType,
    physicsMarks: toNullableNumber(row.physics_marks),
    chemistryMarks: toNullableNumber(row.chemistry_marks),
    mathsMarks: toNullableNumber(row.maths_marks),
    totalMarks: toNullableNumber(row.total_marks),
    isTotalManualOverride: Boolean(row.is_total_manual_override),
    plusTwoPercent: toNullableNumber(row.plus_two_percent),
    keamScore: toNullableNumber(row.keam_score),
    keamRank: toNullableNumber(row.keam_rank),
    remarks: row.remarks ?? '',
    updatedAt: row.updated_at,
  };
}

export function mapMessageRow(row: DbMessageRow): AdminMessage {
  return {
    id: row.id,
    institutionId: row.institution_id,
    senderPortal: row.sender_portal,
    recipientPortal: row.recipient_portal as PortalId | 'ALL',
    subject: row.subject,
    body: row.body,
    priority: row.priority,
    readBy: (row.read_by ?? []) as PortalId[],
    createdAt: row.created_at,
  };
}

export function mapArchiveRow(row: DbArchiveRow): ArchivedSession {
  return {
    id: row.id,
    institutionId: row.institution_id,
    sessionYear: row.session_year,
    archivedAt: row.archived_at,
    archivedBy: row.archived_by,
    notes: row.notes ?? '',
    students: Array.isArray(row.student_snapshot) ? row.student_snapshot : [],
  };
}

export function mapStudentUpdatesToDb(updates: Partial<StudentRecord>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (updates.sessionYear !== undefined) patch.session_year = updates.sessionYear;
  if (updates.department !== undefined) patch.department = updates.department;
  if (updates.listType !== undefined) patch.list_type = updates.listType;
  if (updates.name !== undefined) patch.name = updates.name;
  if (updates.phone !== undefined) patch.phone = updates.phone;
  if (updates.category !== undefined) patch.category = updates.category;
  if (updates.whatsappNo !== undefined) patch.whatsapp_no = updates.whatsappNo;
  if (updates.board !== undefined) patch.board = updates.board;
  if (updates.physicsMarks !== undefined) patch.physics_marks = updates.physicsMarks;
  if (updates.chemistryMarks !== undefined) patch.chemistry_marks = updates.chemistryMarks;
  if (updates.mathsMarks !== undefined) patch.maths_marks = updates.mathsMarks;
  if (updates.totalMarks !== undefined) patch.total_marks = updates.totalMarks;
  if (updates.isTotalManualOverride !== undefined) {
    patch.is_total_manual_override = updates.isTotalManualOverride;
  }
  if (updates.plusTwoPercent !== undefined) patch.plus_two_percent = updates.plusTwoPercent;
  if (updates.keamScore !== undefined) patch.keam_score = updates.keamScore;
  if (updates.keamRank !== undefined) patch.keam_rank = updates.keamRank;
  if (updates.remarks !== undefined) patch.remarks = updates.remarks;
  if (updates.updatedAt !== undefined) patch.updated_at = updates.updatedAt;
  return patch;
}

export async function fetchInstitutionsWithCredentials(): Promise<InstitutionWorkspace[]> {
  const { data: instRows, error: instError } = await supabase
    .from('institutions')
    .select('id, college_name, college_code, city, active_session_year, created_at')
    .order('created_at', { ascending: true });

  if (instError) throw instError;
  const rows = (instRows ?? []) as DbInstitutionRow[];
  if (rows.length === 0) return [];

  const { data: credRows, error: credError } = await supabase
    .from('portal_credentials')
    .select('id, institution_id, portal, username, last_changed_at');

  if (credError) throw credError;
  const creds = (credRows ?? []) as DbPortalCredentialRow[];

  return rows.map((inst) => {
    const credMap = {} as Record<PortalId, PortalCredential>;
    for (const p of ALL_PORTALS) {
      const found = creds.find((c) => c.institution_id === inst.id && c.portal === p.id);
      credMap[p.id] = {
        portalId: p.id,
        username: found?.username ?? `${p.id.toLowerCase()}_admin`,
        passwordHash: '[PROTECTED_BCRYPT]',
        lastChangedAt: found?.last_changed_at ?? inst.created_at,
      };
    }

    return {
      id: inst.id,
      collegeName: inst.college_name,
      collegeCode: inst.college_code,
      city: inst.city,
      activeSessionYear: inst.active_session_year,
      createdAt: inst.created_at,
      credentials: credMap,
    };
  });
}

export async function fetchInstitutionData(institutionId: string): Promise<{
  students: StudentRecord[];
  messages: AdminMessage[];
  archives: ArchivedSession[];
}> {
  const [studentsRes, messagesRes, archivesRes] = await Promise.all([
    supabase
      .from('student_records')
      .select('*')
      .eq('institution_id', institutionId)
      .eq('is_archived', false)
      .order('updated_at', { ascending: false }),
    supabase
      .from('admin_messages')
      .select('*')
      .eq('institution_id', institutionId)
      .order('created_at', { ascending: false }),
    supabase
      .from('archived_sessions')
      .select('*')
      .eq('institution_id', institutionId)
      .order('archived_at', { ascending: false }),
  ]);

  if (studentsRes.error) throw studentsRes.error;
  if (messagesRes.error) throw messagesRes.error;
  if (archivesRes.error) throw archivesRes.error;

  return {
    students: ((studentsRes.data ?? []) as DbStudentRow[]).map(mapStudentRow),
    messages: ((messagesRes.data ?? []) as DbMessageRow[]).map(mapMessageRow),
    archives: ((archivesRes.data ?? []) as DbArchiveRow[]).map(mapArchiveRow),
  };
}

export async function verifyPortalLogin(
  institutionId: string,
  portal: PortalId,
  username: string,
  password: string
): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_portal_password', {
    p_institution_id: institutionId,
    p_portal: portal,
    p_username: username,
    p_password: password,
  });
  if (error) throw error;
  return Boolean(data);
}

export async function changePortalPassword(
  institutionId: string,
  portal: PortalId,
  oldPassword: string,
  newPassword: string
): Promise<string> {
  const { data, error } = await supabase.rpc('change_portal_password', {
    p_institution_id: institutionId,
    p_portal: portal,
    p_old_password: oldPassword,
    p_new_password: newPassword,
  });
  if (error) throw error;
  return String(data);
}

export interface CreateInstitutionPayload {
  collegeName: string;
  collegeCode: string;
  city: string;
  activeSessionYear: string;
  credentials: { portal: PortalId; username: string; password: string }[];
  populateSampleData: boolean;
}

export async function createInstitutionWorkspace(
  payload: CreateInstitutionPayload
): Promise<string> {
  const { data: instId, error } = await supabase.rpc('create_institution_workspace', {
    p_college_name: payload.collegeName,
    p_college_code: payload.collegeCode,
    p_city: payload.city,
    p_active_session_year: payload.activeSessionYear,
    p_credentials: payload.credentials,
  });

  if (error) throw error;
  const newInstitutionId = String(instId);

  if (payload.populateSampleData) {
    const seedRows = generateSeedStudentsForInstitution(
      newInstitutionId,
      payload.activeSessionYear,
      true
    ).map((s) => ({
      institution_id: newInstitutionId,
      session_year: s.sessionYear,
      department: s.department,
      list_type: s.listType,
      name: s.name,
      phone: s.phone,
      category: s.category,
    }));

    const { error: seedError } = await supabase.from('student_records').insert(seedRows);
    if (seedError) throw seedError;
  }

  return newInstitutionId;
}

export async function insertStudentRecord(params: {
  institutionId: string;
  sessionYear: string;
  department: DepartmentCode;
  listType: ListType;
  name: string;
  phone: string;
  category: AdmissionCategory;
}): Promise<StudentRecord> {
  const { data, error } = await supabase
    .from('student_records')
    .insert({
      institution_id: params.institutionId,
      session_year: params.sessionYear,
      department: params.department,
      list_type: params.listType,
      name: params.name,
      phone: params.phone,
      category: params.category,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapStudentRow(data as DbStudentRow);
}

export async function updateStudentRecord(
  studentId: string,
  updates: Partial<StudentRecord>
): Promise<StudentRecord | null> {
  const patch = mapStudentUpdatesToDb(updates);
  if (Object.keys(patch).length === 0) return null;

  const { data, error } = await supabase
    .from('student_records')
    .update(patch)
    .eq('id', studentId)
    .select('*')
    .single();

  if (error) throw error;
  return mapStudentRow(data as DbStudentRow);
}

export async function deleteStudentRecord(studentId: string): Promise<void> {
  const { error } = await supabase.from('student_records').delete().eq('id', studentId);
  if (error) throw error;
}

export async function batchUpsertStudentAcademicFields(
  records: StudentRecord[]
): Promise<void> {
  if (records.length === 0) return;

  const rows = records.map((s) => ({
    id: s.id,
    institution_id: s.institutionId,
    session_year: s.sessionYear,
    department: s.department,
    list_type: s.listType,
    name: s.name,
    phone: s.phone,
    category: s.category,
    whatsapp_no: s.whatsappNo,
    board: s.board,
    physics_marks: s.physicsMarks,
    chemistry_marks: s.chemistryMarks,
    maths_marks: s.mathsMarks,
    total_marks: s.totalMarks,
    is_total_manual_override: Boolean(s.isTotalManualOverride),
    plus_two_percent: s.plusTwoPercent,
    keam_score: s.keamScore,
    keam_rank: s.keamRank,
    remarks: s.remarks,
  }));

  const { error } = await supabase
    .from('student_records')
    .upsert(rows, { onConflict: 'id' });

  if (error) throw error;
}

export async function insertAdminMessage(params: {
  institutionId: string;
  senderPortal: PortalId;
  recipientPortal: PortalId | 'ALL';
  subject: string;
  body: string;
  priority: 'Normal' | 'Urgent';
}): Promise<AdminMessage> {
  const { data, error } = await supabase
    .from('admin_messages')
    .insert({
      institution_id: params.institutionId,
      sender_portal: params.senderPortal,
      recipient_portal: params.recipientPortal,
      subject: params.subject,
      body: params.body,
      priority: params.priority,
      read_by: [params.senderPortal],
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapMessageRow(data as DbMessageRow);
}

export async function markMessagesReadInDb(
  messages: AdminMessage[],
  portal: PortalId
): Promise<void> {
  const unread = messages.filter((m) => !m.readBy.includes(portal));
  if (unread.length === 0) return;

  await Promise.all(
    unread.map(async (m) => {
      const nextReadBy = [...m.readBy, portal];
      const { error } = await supabase
        .from('admin_messages')
        .update({ read_by: nextReadBy })
        .eq('id', m.id);
      if (error) throw error;
    })
  );
}

export async function archiveAndStartNewSessionInDb(params: {
  institutionId: string;
  archiveLabel: string;
  nextSessionYear: string;
  archivedBy: PortalId;
  notes: string;
  students: StudentRecord[];
}): Promise<ArchivedSession> {
  const { data: archiveData, error: archiveError } = await supabase
    .from('archived_sessions')
    .insert({
      institution_id: params.institutionId,
      session_year: params.archiveLabel,
      archived_by: params.archivedBy,
      notes: params.notes,
      student_snapshot: params.students,
    })
    .select('*')
    .single();

  if (archiveError) throw archiveError;

  const { error: deleteError } = await supabase
    .from('student_records')
    .delete()
    .eq('institution_id', params.institutionId)
    .eq('is_archived', false);

  if (deleteError) throw deleteError;

  const { error: instError } = await supabase
    .from('institutions')
    .update({ active_session_year: params.nextSessionYear })
    .eq('id', params.institutionId);

  if (instError) throw instError;

  return mapArchiveRow(archiveData as DbArchiveRow);
}

export async function restoreSampleStudentsInDb(
  institutionId: string,
  sessionYear: string
): Promise<StudentRecord[]> {
  const { error: deleteError } = await supabase
    .from('student_records')
    .delete()
    .eq('institution_id', institutionId)
    .eq('is_archived', false);

  if (deleteError) throw deleteError;

  const seedRows = generateSeedStudentsForInstitution(institutionId, sessionYear, true).map(
    (s) => ({
      institution_id: institutionId,
      session_year: s.sessionYear,
      department: s.department,
      list_type: s.listType,
      name: s.name,
      phone: s.phone,
      category: s.category,
    })
  );

  const { data, error: insertError } = await supabase
    .from('student_records')
    .insert(seedRows)
    .select('*');

  if (insertError) throw insertError;
  return ((data ?? []) as DbStudentRow[]).map(mapStudentRow);
}
