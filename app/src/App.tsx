import React, { useMemo, useState } from 'react';
import {
  Archive,
  Database,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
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
  INITIAL_INSTITUTIONS,
  clearAcademicDataForDepartment,
  fillSampleAcademicDataForDepartment,
  generateInitialArchives,
  generateInitialMessages,
  generateSeedStudentsForInstitution,
} from './data/seedData';
import { filterStudentsByBranch } from './utils/analytics';
import { exportToExcelWorkbook } from './utils/exportUtils';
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

export default function App() {
  // Multi-Institution Workspaces
  const [institutions, setInstitutions] = useState<InstitutionWorkspace[]>(INITIAL_INSTITUTIONS);
  const [activeInstitutionId, setActiveInstitutionId] = useState<string>(
    INITIAL_INSTITUTIONS[0].id
  );

  // Student Records scoped by institutionId (Academic fields start VACANT by default, only Sl. No, Name, Phone, NRI/Management synced from ADMISSION)
  const [studentsByInst, setStudentsByInst] = useState<Record<string, StudentRecord[]>>(() => ({
    [INITIAL_INSTITUTIONS[0].id]: generateSeedStudentsForInstitution(
      INITIAL_INSTITUTIONS[0].id,
      INITIAL_INSTITUTIONS[0].activeSessionYear,
      true
    ),
    [INITIAL_INSTITUTIONS[1].id]: generateSeedStudentsForInstitution(
      INITIAL_INSTITUTIONS[1].id,
      INITIAL_INSTITUTIONS[1].activeSessionYear,
      true
    ),
  }));

  // Realtime Admin Messages scoped by institutionId
  const [messagesByInst, setMessagesByInst] = useState<Record<string, AdminMessage[]>>(() => ({
    [INITIAL_INSTITUTIONS[0].id]: generateInitialMessages(INITIAL_INSTITUTIONS[0].id),
    [INITIAL_INSTITUTIONS[1].id]: generateInitialMessages(INITIAL_INSTITUTIONS[1].id),
  }));

  // Archived Academic Sessions scoped by institutionId
  const [archivesByInst, setArchivesByInst] = useState<Record<string, ArchivedSession[]>>(() => ({
    [INITIAL_INSTITUTIONS[0].id]: generateInitialArchives(INITIAL_INSTITUTIONS[0].id),
    [INITIAL_INSTITUTIONS[1].id]: generateInitialArchives(INITIAL_INSTITUTIONS[1].id),
  }));

  // Currently selected Admin Portal (one of 9 portals: ADMISSION, CSE, CSDS, CSBS, CE, MECH, EC, EEE, DASHBOARD)
  const [activePortal, setActivePortal] = useState<PortalId>('ADMISSION');

  // Portal Lock/Unlock State per institution:
  // By default, ADMISSION is unlocked first so Central Admission is visible, while each of the 7 Department Portals
  // (CSE, CSDS, CSBS, CE, MECH, EC, EEE) and DASHBOARD require their respective Admin to log in before entering/editing data.
  const [unlockedPortalsByInst, setUnlockedPortalsByInst] = useState<
    Record<string, PortalId[]>
  >(() => ({
    [INITIAL_INSTITUTIONS[0].id]: ['ADMISSION'],
    [INITIAL_INSTITUTIONS[1].id]: ['ADMISSION'],
  }));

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

  const activeInstitution = useMemo(
    () =>
      institutions.find((inst) => inst.id === activeInstitutionId) || institutions[0],
    [institutions, activeInstitutionId]
  );

  const liveStudents = useMemo(
    () => studentsByInst[activeInstitution.id] || [],
    [studentsByInst, activeInstitution.id]
  );

  const currentArchives = useMemo(
    () => archivesByInst[activeInstitution.id] || [],
    [archivesByInst, activeInstitution.id]
  );

  const activeArchiveSession = useMemo(
    () => currentArchives.find((a) => a.id === activeArchiveViewId) || null,
    [currentArchives, activeArchiveViewId]
  );

  const displayedStudents = activeArchiveSession
    ? activeArchiveSession.students
    : liveStudents;

  const currentMessages = useMemo(
    () => messagesByInst[activeInstitution.id] || [],
    [messagesByInst, activeInstitution.id]
  );

  const unlockedPortals = useMemo(
    () => unlockedPortalsByInst[activeInstitution.id] || [],
    [unlockedPortalsByInst, activeInstitution.id]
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
  const handleSelectInstitution = (institutionId: string) => {
    setActiveInstitutionId(institutionId);
    setActiveArchiveViewId(null);
  };

  const handleCreateInstitution = (
    newInst: InstitutionWorkspace,
    populateSampleData: boolean
  ) => {
    setInstitutions((prev) => [...prev, newInst]);
    setStudentsByInst((prev) => ({
      ...prev,
      [newInst.id]: populateSampleData
        ? generateSeedStudentsForInstitution(newInst.id, newInst.activeSessionYear, true)
        : [],
    }));
    setMessagesByInst((prev) => ({
      ...prev,
      [newInst.id]: generateInitialMessages(newInst.id),
    }));
    setArchivesByInst((prev) => ({
      ...prev,
      [newInst.id]: [],
    }));
    setUnlockedPortalsByInst((prev) => ({
      ...prev,
      [newInst.id]: ['ADMISSION'],
    }));
    setActiveInstitutionId(newInst.id);
    setActiveArchiveViewId(null);
  };

  // Handlers for Portal Authentication & Password Management
  const handleUpdatePassword = (portalId: PortalId, newPasswordHash: string) => {
    setInstitutions((prev) =>
      prev.map((inst) => {
        if (inst.id !== activeInstitution.id) return inst;
        return {
          ...inst,
          credentials: {
            ...inst.credentials,
            [portalId]: {
              ...inst.credentials[portalId],
              passwordHash: newPasswordHash,
              lastChangedAt: new Date().toISOString(),
            },
          },
        };
      })
    );
  };

  const handleUnlockPortal = (portalId: PortalId) => {
    setUnlockedPortalsByInst((prev) => {
      const current = prev[activeInstitution.id] || [];
      if (current.includes(portalId)) return prev;
      return {
        ...prev,
        [activeInstitution.id]: [...current, portalId],
      };
    });
  };

  const handleLockCurrentPortal = () => {
    setUnlockedPortalsByInst((prev) => {
      const current = prev[activeInstitution.id] || [];
      return {
        ...prev,
        [activeInstitution.id]: current.filter((id) => id !== activePortal),
      };
    });
  };

  const handleUnlockAllForDemo = () => {
    setUnlockedPortalsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: ALL_PORTALS.map((p) => p.id),
    }));
  };

  // Handlers for Real-Time Synced Student Records (ADMISSION -> 7 Departments)
  // CRITICAL: Only Sl. No, Name of Student, Phone Number, and Category (Merit/Management/NRI + Regular/WL)
  // are auto-filled from ADMISSION. All other department columns remain VACANT (null / '') until entered by that Department's Admin!
  const handleAddStudent = (
    department: DepartmentCode,
    listType: ListType,
    name: string,
    phone: string,
    category: AdmissionCategory
  ) => {
    const newRecord: StudentRecord = {
      id: `${activeInstitution.id}-stu-${Date.now()}`,
      institutionId: activeInstitution.id,
      sessionYear: activeInstitution.activeSessionYear,
      department,
      listType,
      name,
      phone,
      category,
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

    setStudentsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: [newRecord, ...(prev[activeInstitution.id] || [])],
    }));
  };

  const handleUpdateStudentField = (
    studentId: string,
    updates: Partial<StudentRecord>
  ) => {
    setStudentsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: (prev[activeInstitution.id] || []).map((stu) =>
        stu.id === studentId ? { ...stu, ...updates } : stu
      ),
    }));
  };

  const handleDeleteStudent = (studentId: string) => {
    setStudentsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: (prev[activeInstitution.id] || []).filter(
        (stu) => stu.id !== studentId
      ),
    }));
  };

  const handleFillSampleAcademicMarksForBranch = (department: DepartmentCode) => {
    setStudentsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: fillSampleAcademicDataForDepartment(
        prev[activeInstitution.id] || [],
        department
      ),
    }));
  };

  const handleClearAcademicMarksForBranch = (department: DepartmentCode) => {
    setStudentsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: clearAcademicDataForDepartment(
        prev[activeInstitution.id] || [],
        department
      ),
    }));
  };

  // Handlers for Internal Admin Messaging
  const handleSendMessage = (
    senderPortal: PortalId,
    recipientPortal: PortalId | 'ALL',
    subject: string,
    body: string,
    priority: 'Normal' | 'Urgent'
  ) => {
    const newMsg: AdminMessage = {
      id: `${activeInstitution.id}-msg-${Date.now()}`,
      institutionId: activeInstitution.id,
      senderPortal,
      recipientPortal,
      subject,
      body,
      priority,
      createdAt: new Date().toISOString(),
      readBy: [senderPortal],
    };

    setMessagesByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: [newMsg, ...(prev[activeInstitution.id] || [])],
    }));
  };

  const handleMarkAllReadForPortal = (portal: PortalId) => {
    setMessagesByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: (prev[activeInstitution.id] || []).map((m) =>
        m.readBy.includes(portal) ? m : { ...m, readBy: [...m.readBy, portal] }
      ),
    }));
  };

  // Handlers for Archive & Start New Session
  const handleArchiveAndStartNewSession = (
    archiveLabel: string,
    nextSessionYear: string,
    notes: string,
    autoDownloadBackup: boolean
  ) => {
    if (autoDownloadBackup && liveStudents.length > 0) {
      exportToExcelWorkbook(
        activeInstitution,
        liveStudents,
        'DASHBOARD',
        `${activeInstitution.collegeCode}_Archive_Backup_${archiveLabel}`
      );
    }

    const newArchive: ArchivedSession = {
      id: `${activeInstitution.id}-arch-${Date.now()}`,
      institutionId: activeInstitution.id,
      sessionYear: archiveLabel,
      archivedAt: new Date().toISOString(),
      archivedBy: activePortal,
      notes,
      students: liveStudents,
    };

    setArchivesByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: [newArchive, ...(prev[activeInstitution.id] || [])],
    }));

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
  };

  const handleRestoreDemoSampleData = () => {
    setStudentsByInst((prev) => ({
      ...prev,
      [activeInstitution.id]: generateSeedStudentsForInstitution(
        activeInstitution.id,
        activeInstitution.activeSessionYear,
        true
      ),
    }));
    setActiveArchiveViewId(null);
  };

  const openDrillDown = (title: string, subtitle: string, students: StudentRecord[]) => {
    setDrillDownState({
      isOpen: true,
      title,
      subtitle,
      students,
    });
  };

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

          {/* Footer with Explicit Sample Data & Supabase Integration Readiness Note */}
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 text-xs text-slate-500">
            <div>
              <span>AcadMetrix Multi-Institution B.Tech Admission &amp; Analytics Platform</span>
              <span className="mx-2">·</span>
              <span>
                Frontend Demonstration Mode: Using sample student data (ready for Supabase PostgreSQL &amp; RLS connection)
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
