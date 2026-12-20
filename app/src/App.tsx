import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Database,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Table2,
  Unlock,
  X,
} from 'lucide-react';
import {
  ALL_PORTALS,
  AdminMessage,
  AdmissionCategory,
  ArchivedSession,
  DEPARTMENTS,
  DepartmentCode,
  InstitutionWorkspace,
  ListType,
  PortalId,
  StudentRecord,
} from './types/admission';
import {
  clearAcademicDataForDepartment,
  fillSampleAcademicDataForDepartment,
} from './data/seedData';
import { filterStudentsByBranch } from './utils/analytics';
import { exportToExcelWorkbook } from './utils/exportUtils';
import { supabase } from './lib/supabaseClient';
import {
  CreateInstitutionPayload,
  DbArchiveRow,
  DbMessageRow,
  DbStudentRow,
  archiveAndStartNewSessionInDb,
  batchUpsertStudentAcademicFields,
  changePortalPassword,
  createInstitutionWorkspace,
  deleteStudentRecord,
  fetchInstitutionData,
  fetchInstitutionsWithCredentials,
  insertAdminMessage,
  insertStudentRecord,
  mapArchiveRow,
  mapMessageRow,
  mapStudentRow,
  markMessagesReadInDb,
  restoreSampleStudentsInDb,
  updateStudentRecord,
  verifyPortalLogin,
} from './services/supabaseService';
import { InstitutionSetupModal } from './components/InstitutionSetupModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { PortalUnlockGate } from './components/PortalUnlockGate';
import { DrillDownModal } from './components/DrillDownModal';
import { AdmissionPortalView } from './components/AdmissionPortalView';
import { DepartmentPortalView } from './components/DepartmentPortalView';
import { SuperAdminDashboardView } from './components/SuperAdminDashboardView';
import { MessagingDrawer } from './components/MessagingDrawer';
import { ArchiveSessionModal } from './components/ArchiveSessionModal';
import { SupabaseSchemaModal } from './components/SupabaseSchemaModal';

const ACTIVE_INST_STORAGE_KEY = 'acadmetrix_active_institution_id';

export default function App() {
  // Multi-Institution Workspaces loaded from Supabase
  const [institutions, setInstitutions] = useState<InstitutionWorkspace[]>([]);
  const [activeInstitutionId, setActiveInstitutionId] = useState<string>('');
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [isLoadingWorkspaceData, setIsLoadingWorkspaceData] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);

  // Student Records, Messages & Archives scoped by institutionId
  const [studentsByInst, setStudentsByInst] = useState<Record<string, StudentRecord[]>>({});
  const [messagesByInst, setMessagesByInst] = useState<Record<string, AdminMessage[]>>({});
  const [archivesByInst, setArchivesByInst] = useState<Record<string, ArchivedSession[]>>({});

  // Currently selected Admin Portal (one of 9 portals: ADMISSION, CSE, CSDS, CSBS, CE, MECH, EC, EEE, DASHBOARD)
  const [activePortal, setActivePortal] = useState<PortalId>('ADMISSION');

  // Portal Lock/Unlock State per institution (ADMISSION unlocked by default)
  const [unlockedPortalsByInst, setUnlockedPortalsByInst] = useState<
    Record<string, PortalId[]>
  >({});

  // Read-only Archive Viewing Mode (null = live active session)
  const [activeArchiveViewId, setActiveArchiveViewId] = useState<string | null>(null);

  // Modals & Drawers State
  const [isInstitutionModalOpen, setIsInstitutionModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isMessagingOpen, setIsMessagingOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Drill-Down Modal State (for interactive bar charts)
  const [drillDownState, setDrillDownState] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
    students: StudentRecord[];
  }>({
    isOpen: false,
    title: '',
    subtitle: '',
    students: [],
  });

  // Debounce refs for smooth inline spreadsheet editing
  const pendingTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pendingPatchesRef = useRef<Map<string, Partial<StudentRecord>>>(new Map());

  const flushPendingStudentUpdates = useCallback(async () => {
    const entries = Array.from(pendingPatchesRef.current.entries());
    for (const timer of pendingTimersRef.current.values()) {
      clearTimeout(timer);
    }
    pendingTimersRef.current.clear();
    pendingPatchesRef.current.clear();

    if (entries.length === 0) return;

    setSyncStatus('saving');
    try {
      await Promise.all(
        entries.map(([studentId, patch]) => updateStudentRecord(studentId, patch))
      );
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to save student changes.');
    }
  }, []);

  const loadInstitutions = useCallback(async () => {
    setIsBootstrapping(true);
    setBootstrapError(null);
    try {
      const list = await fetchInstitutionsWithCredentials();
      setInstitutions(list);
      setUnlockedPortalsByInst((prev) => {
        const next = { ...prev };
        for (const inst of list) {
          if (!next[inst.id]) {
            next[inst.id] = ['ADMISSION'];
          }
        }
        return next;
      });
      if (list.length > 0) {
        const savedId = window.localStorage.getItem(ACTIVE_INST_STORAGE_KEY);
        const preferred = list.find((i) => i.id === savedId) || list[0];
        setActiveInstitutionId((current) =>
          current && list.some((i) => i.id === current) ? current : preferred.id
        );
      }
    } catch (err) {
      setBootstrapError(
        err instanceof Error ? err.message : 'Could not connect to Supabase.'
      );
    } finally {
      setIsBootstrapping(false);
    }
  }, []);

  useEffect(() => {
    loadInstitutions();
  }, [loadInstitutions]);

  useEffect(() => {
    if (!activeInstitutionId) return;
    window.localStorage.setItem(ACTIVE_INST_STORAGE_KEY, activeInstitutionId);

    let cancelled = false;
    setIsLoadingWorkspaceData(true);

    fetchInstitutionData(activeInstitutionId)
      .then(({ students, messages, archives }) => {
        if (cancelled) return;
        setStudentsByInst((prev) => ({ ...prev, [activeInstitutionId]: students }));
        setMessagesByInst((prev) => ({ ...prev, [activeInstitutionId]: messages }));
        setArchivesByInst((prev) => ({ ...prev, [activeInstitutionId]: archives }));
        setSyncError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setSyncStatus('error');
        setSyncError(
          err instanceof Error ? err.message : 'Failed to load institution records.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingWorkspaceData(false);
      });

    const channel = supabase
      .channel(`acadmetrix-inst-${activeInstitutionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_records',
          filter: `institution_id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const mapped = mapStudentRow(payload.new as DbStudentRow);
            setStudentsByInst((prev) => {
              const current = prev[activeInstitutionId] || [];
              if (current.some((s) => s.id === mapped.id)) return prev;
              return { ...prev, [activeInstitutionId]: [mapped, ...current] };
            });
          } else if (payload.eventType === 'UPDATE') {
            const mapped = mapStudentRow(payload.new as DbStudentRow);
            if (pendingPatchesRef.current.has(mapped.id)) return;
            setStudentsByInst((prev) => ({
              ...prev,
              [activeInstitutionId]: (prev[activeInstitutionId] || []).map((s) =>
                s.id === mapped.id ? mapped : s
              ),
            }));
          } else if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string }).id;
            if (!deletedId) return;
            setStudentsByInst((prev) => ({
              ...prev,
              [activeInstitutionId]: (prev[activeInstitutionId] || []).filter(
                (s) => s.id !== deletedId
              ),
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'admin_messages',
          filter: `institution_id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const mapped = mapMessageRow(payload.new as DbMessageRow);
            setMessagesByInst((prev) => {
              const current = prev[activeInstitutionId] || [];
              if (current.some((m) => m.id === mapped.id)) return prev;
              return { ...prev, [activeInstitutionId]: [mapped, ...current] };
            });
          } else if (payload.eventType === 'UPDATE') {
            const mapped = mapMessageRow(payload.new as DbMessageRow);
            setMessagesByInst((prev) => ({
              ...prev,
              [activeInstitutionId]: (prev[activeInstitutionId] || []).map((m) =>
                m.id === mapped.id ? mapped : m
              ),
            }));
          } else if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string }).id;
            if (!deletedId) return;
            setMessagesByInst((prev) => ({
              ...prev,
              [activeInstitutionId]: (prev[activeInstitutionId] || []).filter(
                (m) => m.id !== deletedId
              ),
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'archived_sessions',
          filter: `institution_id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          const mapped = mapArchiveRow(payload.new as DbArchiveRow);
          setArchivesByInst((prev) => {
            const current = prev[activeInstitutionId] || [];
            if (current.some((a) => a.id === mapped.id)) return prev;
            return { ...prev, [activeInstitutionId]: [mapped, ...current] };
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'institutions',
          filter: `id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          const updated = payload.new as {
            id: string;
            college_name: string;
            college_code: string;
            city: string;
            active_session_year: string;
          };
          setInstitutions((prev) =>
            prev.map((inst) =>
              inst.id === updated.id
                ? {
                    ...inst,
                    collegeName: updated.college_name,
                    collegeCode: updated.college_code,
                    city: updated.city,
                    activeSessionYear: updated.active_session_year,
                  }
                : inst
            )
          );
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      cancelled = true;
      setRealtimeConnected(false);
      supabase.removeChannel(channel);
      flushPendingStudentUpdates();
    };
  }, [activeInstitutionId, flushPendingStudentUpdates]);

  const activeInstitution = useMemo(
    () =>
      institutions.find((inst) => inst.id === activeInstitutionId) || institutions[0],
    [institutions, activeInstitutionId]
  );

  const liveStudents = useMemo(
    () => (activeInstitution ? studentsByInst[activeInstitution.id] || [] : []),
    [studentsByInst, activeInstitution]
  );

  const currentArchives = useMemo(
    () => (activeInstitution ? archivesByInst[activeInstitution.id] || [] : []),
    [archivesByInst, activeInstitution]
  );

  const activeArchiveSession = useMemo(
    () => currentArchives.find((a) => a.id === activeArchiveViewId) || null,
    [currentArchives, activeArchiveViewId]
  );

  const displayedStudents = activeArchiveSession
    ? activeArchiveSession.students
    : liveStudents;

  const currentMessages = useMemo(
    () => (activeInstitution ? messagesByInst[activeInstitution.id] || [] : []),
    [messagesByInst, activeInstitution]
  );

  const unlockedPortals = useMemo(
    () => (activeInstitution ? unlockedPortalsByInst[activeInstitution.id] || ['ADMISSION'] : []),
    [unlockedPortalsByInst, activeInstitution]
  );

  const isCurrentPortalUnlocked = unlockedPortals.includes(activePortal);

  // Count unread messages for activePortal
  const unreadCountForPortal = useMemo(
    () =>
      currentMessages.filter(
        (m) =>
          (m.recipientPortal === 'ALL' || m.recipientPortal === activePortal) &&
          !m.readBy.includes(activePortal)
      ).length,
    [currentMessages, activePortal]
  );

  // Handlers for Multi-Institution Management
  const handleSelectInstitution = async (institutionId: string) => {
    await flushPendingStudentUpdates();
    setActiveInstitutionId(institutionId);
    setActiveArchiveViewId(null);
  };

  const handleCreateInstitution = async (payload: CreateInstitutionPayload) => {
    await flushPendingStudentUpdates();
    setSyncStatus('saving');
    try {
      const newInstitutionId = await createInstitutionWorkspace(payload);
      const updatedList = await fetchInstitutionsWithCredentials();
      setInstitutions(updatedList);
      setUnlockedPortalsByInst((prev) => ({
        ...prev,
        [newInstitutionId]: ['ADMISSION'],
      }));
      setActiveInstitutionId(newInstitutionId);
      setActiveArchiveViewId(null);
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      const msg = err instanceof Error ? err.message : 'Failed to create institution.';
      setSyncError(msg);
      throw err;
    }
  };

  // Handlers for Portal Authentication & Password Management
  const handleVerifyPortalCredentials = async (
    portalId: PortalId,
    username: string,
    password: string
  ): Promise<boolean> => {
    if (!activeInstitution) return false;
    return verifyPortalLogin(activeInstitution.id, portalId, username, password);
  };

  const handleUpdatePassword = async (
    portalId: PortalId,
    oldPassword: string,
    newPassword: string
  ) => {
    if (!activeInstitution) return;
    const updatedAt = await changePortalPassword(
      activeInstitution.id,
      portalId,
      oldPassword,
      newPassword
    );
    setInstitutions((prev) =>
      prev.map((inst) => {
        if (inst.id !== activeInstitution.id) return inst;
        return {
          ...inst,
          credentials: {
            ...inst.credentials,
            [portalId]: {
              ...inst.credentials[portalId],
              lastChangedAt: updatedAt,
            },
          },
        };
      })
    );
  };

  const handleUnlockPortal = (portalId: PortalId) => {
    if (!activeInstitution) return;
    setUnlockedPortalsByInst((prev) => {
      const current = prev[activeInstitution.id] || ['ADMISSION'];
      if (current.includes(portalId)) return prev;
      return {
        ...prev,
        [activeInstitution.id]: [...current, portalId],
      };
    });
  };

  const handleLockCurrentPortal = () => {
    if (!activeInstitution) return;
    setUnlockedPortalsByInst((prev) => {
      const current = prev[activeInstitution.id] || [];
      return {
        ...prev,
        [activeInstitution.id]: current.filter((id) => id !== activePortal),
      };
    });
  };

  const handleUnlockAllForDemo = () => {
    if (!activeInstitution) return;
    setUnlockedPortalsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: ALL_PORTALS.map((p) => p.id),
    }));
  };

  // Handlers for Real-Time Synced Student Records (ADMISSION -> 7 Departments)
  const handleAddStudent = async (
    department: DepartmentCode,
    listType: ListType,
    name: string,
    phone: string,
    category: AdmissionCategory
  ) => {
    if (!activeInstitution) return;
    setSyncStatus('saving');
    try {
      const created = await insertStudentRecord({
        institutionId: activeInstitution.id,
        sessionYear: activeInstitution.activeSessionYear,
        department,
        listType,
        name,
        phone,
        category,
      });
      setStudentsByInst((prev) => {
        const current = prev[activeInstitution.id] || [];
        if (current.some((s) => s.id === created.id)) return prev;
        return {
          ...prev,
          [activeInstitution.id]: [created, ...current],
        };
      });
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to add student record.');
    }
  };

  const handleUpdateStudentField = (
    studentId: string,
    updates: Partial<StudentRecord>
  ) => {
    if (!activeInstitution) return;
    const instId = activeInstitution.id;

    // Optimistic local state update for responsive spreadsheet editing
    setStudentsByInst((prev) => ({
      ...prev,
      [instId]: (prev[instId] || []).map((stu) =>
        stu.id === studentId ? { ...stu, ...updates } : stu
      ),
    }));

    // Merge patch and debounce write to Supabase
    const prevPatch = pendingPatchesRef.current.get(studentId) || {};
    pendingPatchesRef.current.set(studentId, { ...prevPatch, ...updates });

    const existingTimer = pendingTimersRef.current.get(studentId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(async () => {
      const patch = pendingPatchesRef.current.get(studentId);
      pendingTimersRef.current.delete(studentId);
      pendingPatchesRef.current.delete(studentId);
      if (!patch) return;

      setSyncStatus('saving');
      try {
        await updateStudentRecord(studentId, patch);
        setSyncStatus('idle');
        setSyncError(null);
      } catch (err) {
        setSyncStatus('error');
        setSyncError(
          err instanceof Error ? err.message : 'Failed to save student changes.'
        );
      }
    }, 350);

    pendingTimersRef.current.set(studentId, timer);
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!activeInstitution) return;
    const instId = activeInstitution.id;

    const existingTimer = pendingTimersRef.current.get(studentId);
    if (existingTimer) clearTimeout(existingTimer);
    pendingTimersRef.current.delete(studentId);
    pendingPatchesRef.current.delete(studentId);

    const previous = studentsByInst[instId] || [];
    setStudentsByInst((prev) => ({
      ...prev,
      [instId]: previous.filter((stu) => stu.id !== studentId),
    }));

    setSyncStatus('saving');
    try {
      await deleteStudentRecord(studentId);
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setStudentsByInst((prev) => ({ ...prev, [instId]: previous }));
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to delete student.');
    }
  };

  const handleFillSampleAcademicMarksForBranch = async (department: DepartmentCode) => {
    if (!activeInstitution) return;
    await flushPendingStudentUpdates();
    const instId = activeInstitution.id;
    const current = studentsByInst[instId] || [];
    const updatedAll = fillSampleAcademicDataForDepartment(current, department);
    const branchUpdated = updatedAll.filter((s) => s.department === department);

    setStudentsByInst((prev) => ({ ...prev, [instId]: updatedAll }));
    setSyncStatus('saving');
    try {
      await batchUpsertStudentAcademicFields(branchUpdated);
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setStudentsByInst((prev) => ({ ...prev, [instId]: current }));
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Failed to fill sample academic marks.'
      );
    }
  };

  const handleClearAcademicMarksForBranch = async (department: DepartmentCode) => {
    if (!activeInstitution) return;
    await flushPendingStudentUpdates();
    const instId = activeInstitution.id;
    const current = studentsByInst[instId] || [];
    const updatedAll = clearAcademicDataForDepartment(current, department);
    const branchUpdated = updatedAll.filter((s) => s.department === department);

    setStudentsByInst((prev) => ({ ...prev, [instId]: updatedAll }));
    setSyncStatus('saving');
    try {
      await batchUpsertStudentAcademicFields(branchUpdated);
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setStudentsByInst((prev) => ({ ...prev, [instId]: current }));
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Failed to clear academic marks.'
      );
    }
  };

  // Handlers for Internal Admin Messaging
  const handleSendMessage = async (
    senderPortal: PortalId,
    recipientPortal: PortalId | 'ALL',
    subject: string,
    body: string,
    priority: 'Normal' | 'Urgent'
  ) => {
    if (!activeInstitution) return;
    const instId = activeInstitution.id;
    setSyncStatus('saving');
    try {
      const created = await insertAdminMessage({
        institutionId: instId,
        senderPortal,
        recipientPortal,
        subject,
        body,
        priority,
      });
      setMessagesByInst((prev) => {
        const current = prev[instId] || [];
        if (current.some((m) => m.id === created.id)) return prev;
        return { ...prev, [instId]: [created, ...current] };
      });
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to send message.');
    }
  };

  const handleMarkAllReadForPortal = async (portal: PortalId) => {
    if (!activeInstitution) return;
    const instId = activeInstitution.id;
    const current = messagesByInst[instId] || [];
    setMessagesByInst((prev) => ({
      ...prev,
      [instId]: current.map((m) =>
        m.readBy.includes(portal) ? m : { ...m, readBy: [...m.readBy, portal] }
      ),
    }));

    try {
      await markMessagesReadInDb(current, portal);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to update read status.');
    }
  };

  // Handlers for Archive & Start New Session
  const handleArchiveAndStartNewSession = async (
    archiveLabel: string,
    nextSessionYear: string,
    notes: string,
    autoDownloadBackup: boolean
  ) => {
    if (!activeInstitution) return;
    await flushPendingStudentUpdates();

    if (autoDownloadBackup && liveStudents.length > 0) {
      exportToExcelWorkbook(
        activeInstitution,
        liveStudents,
        'DASHBOARD',
        `${activeInstitution.collegeCode}_Archive_Backup_${archiveLabel}`
      );
    }

    setSyncStatus('saving');
    try {
      const createdArchive = await archiveAndStartNewSessionInDb({
        institutionId: activeInstitution.id,
        archiveLabel,
        nextSessionYear,
        archivedBy: activePortal,
        notes,
        students: liveStudents,
      });

      setArchivesByInst((prev) => {
        const current = prev[activeInstitution.id] || [];
        if (current.some((a) => a.id === createdArchive.id)) return prev;
        return {
          ...prev,
          [activeInstitution.id]: [createdArchive, ...current],
        };
      });

      setStudentsByInst((prev) => ({
        ...prev,
        [activeInstitution.id]: [],
      }));

      setInstitutions((prev) =>
        prev.map((inst) =>
          inst.id === activeInstitution.id
            ? { ...inst, activeSessionYear: nextSessionYear }
            : inst
        )
      );

      setActiveArchiveViewId(null);
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Failed to archive academic session.'
      );
    }
  };

  const handleRestoreDemoSampleData = async () => {
    if (!activeInstitution) return;
    await flushPendingStudentUpdates();
    setSyncStatus('saving');
    try {
      const restored = await restoreSampleStudentsInDb(
        activeInstitution.id,
        activeInstitution.activeSessionYear
      );
      setStudentsByInst((prev) => ({
        ...prev,
        [activeInstitution.id]: restored,
      }));
      setActiveArchiveViewId(null);
      setSyncStatus('idle');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Failed to restore sample dataset.'
      );
    }
  };

  const openDrillDown = (title: string, subtitle: string, students: StudentRecord[]) => {
    setDrillDownState({
      isOpen: true,
      title,
      subtitle,
      students,
    });
  };

  if (isBootstrapping) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-6 text-slate-800">
        <Loader2 className="h-8 w-8 animate-spin text-[#1E3A8A]" />
        <p className="mt-3 font-display text-sm font-semibold">
          Connecting to Supabase PostgreSQL Workspace...
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Loading institutions, portal credentials, and Realtime sync channels
        </p>
      </div>
    );
  }

  if (bootstrapError || !activeInstitution) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-6 text-slate-800">
        <div className="max-w-md rounded-lg border border-red-200 bg-white p-6 text-center shadow-xs">
          <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
          <h1 className="mt-3 font-display text-base font-bold text-slate-900">
            Supabase Connection Error
          </h1>
          <p className="mt-1.5 text-xs text-slate-600">
            {bootstrapError || 'No institutions found in the Supabase database.'}
          </p>
          <button
            type="button"
            onClick={loadInstitutions}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: 3-Zone Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-6 py-3">
        {/* Zone 1: Single text element wordmark (with mobile drawer trigger) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            aria-label="Toggle Portal Navigation Sidebar"
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            {isMobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActivePortal('ADMISSION');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AcadMetrix B.Tech Platform
          </a>
        </div>

        {/* Zone 2: 4–5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="hover:text-slate-900 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Change Password ({activePortal})
          </button>
          <button
            type="button"
            onClick={() => setIsMessagingOpen(true)}
            className="hover:text-slate-900 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Admin Comms {unreadCountForPortal > 0 ? `(${unreadCountForPortal})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setIsArchiveModalOpen(true)}
            className="hover:text-slate-900 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Session Archives ({currentArchives.length})
          </button>
          <button
            type="button"
            onClick={() => setIsSchemaModalOpen(true)}
            className="hover:text-slate-900 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Supabase SQL Schema
          </button>
          {isCurrentPortalUnlocked && (
            <button
              type="button"
              onClick={handleLockCurrentPortal}
              className="text-red-600 hover:text-red-700 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Logout {activePortal}
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsInstitutionModalOpen(true)}
            className="rounded-md bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
          >
            Switch Institution ({activeInstitution.collegeCode})
          </button>
        </div>
      </header>

      {/* Main Workspace Body (Sidebar + Viewport) */}
      <div className="flex flex-1">
        {/* Sidebar Navigation (All 9 Admin Portals Compact & Always Visible) */}
        <aside
          className={`fixed inset-y-0 left-0 z-20 w-64 shrink-0 transform overflow-y-auto border-r border-slate-200 bg-white pt-14 transition-transform lg:static lg:translate-x-0 lg:pt-0 ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex min-h-full flex-col justify-between p-3.5">
            <div className="space-y-4">
              {/* Active Institution Summary Block */}
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-semibold text-[#1E3A8A]">
                    {activeInstitution.collegeCode}
                  </span>
                  <span className="font-mono">Batch {activeInstitution.activeSessionYear}</span>
                </div>
                <div className="mt-0.5 font-display text-xs font-bold text-slate-900">
                  {activeInstitution.collegeName}
                </div>
                <div className="mt-1.5 flex items-center justify-between border-t border-slate-200 pt-1.5 text-[11px] text-slate-600">
                  <span>Total Synced Records</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {displayedStudents.length}
                  </span>
                </div>
              </div>

              {/* Group 1: Central Admission & Super Admin Dashboard Portals */}
              <div>
                <div className="mb-1.5 px-2 text-[11px] font-semibold tracking-wider text-slate-400">
                  1. Central &amp; Super Admin (2)
                </div>
                <div className="space-y-1">
                  {(['ADMISSION', 'DASHBOARD'] as const).map((portalId) => {
                    const isSelected = activePortal === portalId;
                    const isUnlocked = unlockedPortals.includes(portalId);
                    return (
                      <button
                        key={portalId}
                        type="button"
                        onClick={() => {
                          setActivePortal(portalId);
                          setIsMobileSidebarOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#1E3A8A] text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {portalId === 'DASHBOARD' ? (
                            <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Table2 className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{portalId}</span>
                        </span>
                        <span className="flex items-center gap-1.5 font-mono text-[11px]">
                          {portalId === 'ADMISSION' ? (
                            <span className={isSelected ? 'text-blue-100' : 'text-slate-400'}>
                              Central Entry
                            </span>
                          ) : (
                            <span className={isSelected ? 'text-blue-100' : 'text-slate-400'}>
                              Super Admin
                            </span>
                          )}
                          {isUnlocked ? (
                            <Unlock className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Lock className="h-3 w-3 opacity-75" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: All 7 Engineering Department Admin Portals (CSE, CSDS, CSBS, CE, MECH, EC, EEE) */}
              <div>
                <div className="mb-1.5 px-2 text-[11px] font-semibold tracking-wider text-slate-400">
                  2. Department Admin Portals (7)
                </div>
                <div className="space-y-1">
                  {DEPARTMENTS.map((dept) => {
                    const isSelected = activePortal === dept.code;
                    const isUnlocked = unlockedPortals.includes(dept.code);
                    const branchList = filterStudentsByBranch(displayedStudents, dept.code);
                    const regCount = branchList.filter((s) => s.listType === 'REGULAR').length;
                    const wlCount = branchList.filter((s) => s.listType === 'WL').length;

                    return (
                      <button
                        key={dept.code}
                        type="button"
                        onClick={() => {
                          setActivePortal(dept.code);
                          setIsMobileSidebarOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-[#1E3A8A] font-semibold text-white'
                            : 'font-medium text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-11 font-mono font-bold">{dept.code}</span>
                          <span
                            className={`truncate text-[11px] ${
                              isSelected ? 'text-blue-100' : 'text-slate-500'
                            }`}
                          >
                            {dept.shortName}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                          <span className={isSelected ? 'text-white' : 'text-slate-600'}>
                            {regCount}+{wlCount}WL
                          </span>
                          {isUnlocked ? (
                            <Unlock className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Lock className="h-3 w-3 opacity-70" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sidebar Bottom Actions */}
            <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              <button
                type="button"
                onClick={() => setIsChangePasswordOpen(true)}
                className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="h-3.5 w-3.5 text-[#1E3A8A]" />
                  <span>Change {activePortal} Password</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsSchemaModalOpen(true)}
                className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <span className="flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 text-slate-500" />
                  <span>Supabase SQL &amp; RLS</span>
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 p-5 lg:p-7">
          {/* Always-Visible 9-Portal Quick Switcher Bar (Ensures CSE, CSDS, CSBS, CE, MECH, EC, EEE, ADMISSION, and DASHBOARD are visible on every screen size) */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1.5 text-xs font-semibold text-slate-500">
                9 Admin Portals:
              </span>
              {ALL_PORTALS.map((portal) => {
                const isSelected = activePortal === portal.id;
                const isUnlocked = unlockedPortals.includes(portal.id);
                return (
                  <button
                    key={portal.id}
                    type="button"
                    onClick={() => setActivePortal(portal.id)}
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <span>{portal.label}</span>
                    {isUnlocked ? (
                      <Unlock
                        className={`h-3 w-3 ${
                          isSelected ? 'text-emerald-300' : 'text-emerald-600'
                        }`}
                      />
                    ) : (
                      <Lock
                        className={`h-3 w-3 ${
                          isSelected ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${
                  syncStatus === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : syncStatus === 'saving' || isLoadingWorkspaceData
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : realtimeConnected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    syncStatus === 'error'
                      ? 'bg-red-600'
                      : syncStatus === 'saving' || isLoadingWorkspaceData
                      ? 'animate-pulse bg-amber-500'
                      : realtimeConnected
                      ? 'bg-emerald-500'
                      : 'bg-slate-400'
                  }`}
                />
                {syncStatus === 'saving'
                  ? 'Saving to Supabase...'
                  : isLoadingWorkspaceData
                  ? 'Loading workspace...'
                  : realtimeConnected
                  ? 'Supabase Realtime Live'
                  : 'Supabase Connected'}
              </span>

              {isCurrentPortalUnlocked && (
                <button
                  type="button"
                  onClick={handleLockCurrentPortal}
                  className="flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Lock / Logout {activePortal}</span>
                </button>
              )}
            </div>
          </div>

          {/* Sync Error Banner */}
          {syncError && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>
                  <strong>Supabase Sync Error:</strong> {syncError}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="rounded px-2 py-0.5 font-semibold text-red-700 hover:bg-red-100"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Read-Only Archive Viewing Banner */}
          {activeArchiveSession && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 px-5 py-3 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <Archive className="h-4 w-4 text-amber-800" />
                <span>
                  <strong>Read-Only Historical Archive Mode:</strong> Viewing archived batch{' '}
                  <strong className="font-mono">{activeArchiveSession.sessionYear}</strong> (
                  {activeArchiveSession.students.length} records · {activeArchiveSession.notes})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveArchiveViewId(null)}
                className="flex items-center gap-1.5 rounded bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-950"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Exit Archive &amp; Return to Active {activeInstitution.activeSessionYear}</span>
              </button>
            </div>
          )}

          {/* Check if active portal is locked — requires respective Admin login */}
          {!isCurrentPortalUnlocked ? (
            <PortalUnlockGate
              portalId={activePortal}
              credential={activeInstitution.credentials[activePortal]}
              collegeName={activeInstitution.collegeName}
              onVerifyCredentials={handleVerifyPortalCredentials}
              onUnlockSuccess={handleUnlockPortal}
              onUnlockAllForDemo={handleUnlockAllForDemo}
            />
          ) : activePortal === 'DASHBOARD' ? (
            <SuperAdminDashboardView
              institution={activeInstitution}
              students={displayedStudents}
              unreadMessageCount={unreadCountForPortal}
              onDrillDown={openDrillDown}
              onNavigateToPortal={(p) => setActivePortal(p)}
              onOpenMessaging={() => setIsMessagingOpen(true)}
              onOpenArchiveModal={() => setIsArchiveModalOpen(true)}
              onOpenSchemaModal={() => setIsSchemaModalOpen(true)}
            />
          ) : activePortal === 'ADMISSION' ? (
            <AdmissionPortalView
              institution={activeInstitution}
              students={displayedStudents}
              isReadOnlyArchive={Boolean(activeArchiveSession)}
              onAddStudent={handleAddStudent}
              onUpdateStudentField={handleUpdateStudentField}
              onDeleteStudent={handleDeleteStudent}
              onNavigateToPortal={(p) => setActivePortal(p)}
            />
          ) : (
            <DepartmentPortalView
              department={activePortal as DepartmentCode}
              institution={activeInstitution}
              allStudents={displayedStudents}
              isReadOnlyArchive={Boolean(activeArchiveSession)}
              onUpdateStudentField={handleUpdateStudentField}
              onFillSampleAcademicMarksForBranch={handleFillSampleAcademicMarksForBranch}
              onClearAcademicMarksForBranch={handleClearAcademicMarksForBranch}
              onDrillDownCategory={(_cat, list, label) =>
                openDrillDown(
                  label,
                  `${activeInstitution.collegeName} (${activeInstitution.activeSessionYear})`,
                  list
                )
              }
            />
          )}

          {/* Footer with Live Supabase PostgreSQL & Realtime Connection Status */}
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 text-xs text-slate-500">
            <div>
              <span>AcadMetrix Multi-Institution B.Tech Admission &amp; Analytics Platform</span>
              <span className="mx-2">·</span>
              <span>
                Connected to Supabase PostgreSQL ({activeInstitution.collegeCode}) with RLS &amp; Realtime Sync
              </span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIsSchemaModalOpen(true)}
                className="font-medium text-[#1E3A8A] hover:underline"
              >
                View Complete Supabase SQL Schema
              </button>
              <button
                type="button"
                onClick={() => setIsArchiveModalOpen(true)}
                className="font-medium text-slate-700 hover:underline"
              >
                Manage Session Archives
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Modals & Drawers */}
      <InstitutionSetupModal
        isOpen={isInstitutionModalOpen}
        onClose={() => setIsInstitutionModalOpen(false)}
        institutions={institutions}
        activeInstitutionId={activeInstitution.id}
        onSelectInstitution={handleSelectInstitution}
        onCreateInstitution={handleCreateInstitution}
      />

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        portalId={activePortal}
        credential={activeInstitution.credentials[activePortal]}
        collegeName={activeInstitution.collegeName}
        onUpdatePassword={handleUpdatePassword}
      />

      <DrillDownModal
        isOpen={drillDownState.isOpen}
        onClose={() => setDrillDownState((prev) => ({ ...prev, isOpen: false }))}
        title={drillDownState.title}
        subtitle={drillDownState.subtitle}
        students={drillDownState.students}
      />

      <MessagingDrawer
        isOpen={isMessagingOpen}
        onClose={() => setIsMessagingOpen(false)}
        activePortal={activePortal}
        collegeName={activeInstitution.collegeName}
        messages={currentMessages}
        onSendMessage={handleSendMessage}
        onMarkAllReadForPortal={handleMarkAllReadForPortal}
      />

      <ArchiveSessionModal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        institution={activeInstitution}
        currentStudents={liveStudents}
        archives={currentArchives}
        activeArchiveViewId={activeArchiveViewId}
        onArchiveAndStartNewSession={handleArchiveAndStartNewSession}
        onSelectArchiveToView={setActiveArchiveViewId}
        onRestoreDemoSampleData={handleRestoreDemoSampleData}
      />

      <SupabaseSchemaModal
        isOpen={isSchemaModalOpen}
        onClose={() => setIsSchemaModalOpen(false)}
      />
    </div>
  );
}
