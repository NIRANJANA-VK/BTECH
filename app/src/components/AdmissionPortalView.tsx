import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AdmissionCategory,
  DEPARTMENTS,
  DepartmentCode,
  InstitutionWorkspace,
  ListType,
  PortalId,
  StudentRecord,
} from '../types/admission';
import { filterStudentsByBranch } from '../utils/analytics';
import { exportToExcelWorkbook, exportToPdfReport } from '../utils/exportUtils';

interface AdmissionPortalViewProps {
  institution: InstitutionWorkspace;
  students: StudentRecord[];
  isReadOnlyArchive?: boolean;
  onAddStudent: (
    department: DepartmentCode,
    listType: ListType,
    name: string,
    phone: string,
    category: AdmissionCategory
  ) => void;
  onUpdateStudentField: (
    studentId: string,
    updates: Partial<StudentRecord>
  ) => void;
  onDeleteStudent: (studentId: string) => void;
  onNavigateToPortal: (portal: PortalId) => void;
}

export const AdmissionPortalView: React.FC<AdmissionPortalViewProps> = ({
  institution,
  students,
  isReadOnlyArchive = false,
  onAddStudent,
  onUpdateStudentField,
  onDeleteStudent,
  onNavigateToPortal,
}) => {
  const [activeDept, setActiveDept] = useState<DepartmentCode>('CSE');
  const [activeListType, setActiveListType] = useState<ListType>('REGULAR');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Add Row State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCategory, setNewCategory] = useState<AdmissionCategory>('Management');
  const [addError, setAddError] = useState('');

  // Delete Confirmation Modal State
  const [studentPendingDelete, setStudentPendingDelete] = useState<StudentRecord | null>(null);

  const currentTabStudents = filterStudentsByBranch(students, activeDept, activeListType);
  const filteredStudents = currentTabStudents.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
    );
  });

  const activeDeptMeta = DEPARTMENTS.find((d) => d.code === activeDept)!;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyArchive) return;
    if (!newName.trim()) {
      setAddError('Student Name is required.');
      return;
    }
    if (!newPhone.trim()) {
      setAddError('Phone Number is required.');
      return;
    }
    onAddStudent(
      activeDept,
      activeListType,
      newName.trim(),
      newPhone.trim(),
      newCategory
    );
    setNewName('');
    setNewPhone('');
    setAddError('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>ADMISSION CENTRAL REGISTRY</span>
            <span>·</span>
            <span>7 Engineering Branches × Regular & Waiting List</span>
            <span>·</span>
            <span className="font-mono text-[#1E3A8A]">
              Auto-Syncs with {activeDept} Admin Page
            </span>
          </div>
          <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900">
            Central Admission Spreadsheet — {activeDept} {activeListType === 'WL' ? 'WL (Waiting List)' : '(Regular List)'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateToPortal(activeDept)}
            className="flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100/70"
          >
            <span>Open {activeDept} Dept Page</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exportToExcelWorkbook(institution, students, 'ADMISSION')}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            <span>Export 14-Tab Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => exportToPdfReport(institution, students, 'ADMISSION')}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-[#1E3A8A]" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* 7 Main Department Tabs */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center overflow-x-auto border-b border-slate-200 bg-slate-50/80 px-2 pt-2">
          {DEPARTMENTS.map((dept) => {
            const deptRegCount = filterStudentsByBranch(students, dept.code, 'REGULAR').length;
            const deptWlCount = filterStudentsByBranch(students, dept.code, 'WL').length;
            const isSelected = activeDept === dept.code;
            return (
              <button
                key={dept.code}
                type="button"
                onClick={() => setActiveDept(dept.code)}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-[#1E3A8A] bg-white text-[#1E3A8A]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="font-mono">{dept.code}</span>
                <span className="font-mono text-[11px] font-normal text-slate-500 tabular-nums">
                  ({deptRegCount} Reg · {deptWlCount} WL)
                </span>
              </button>
            );
          })}
        </div>

        {/* 2 Sub-Tabs per Department (Regular List vs Waiting List) + Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveListType('REGULAR')}
                className={`rounded px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeListType === 'REGULAR'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {activeDept} (Regular List · {filterStudentsByBranch(students, activeDept, 'REGULAR').length})
              </button>
              <button
                type="button"
                onClick={() => setActiveListType('WL')}
                className={`rounded px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeListType === 'WL'
                    ? 'bg-white text-amber-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {activeDept} WL (Waiting List · {filterStudentsByBranch(students, activeDept, 'WL').length})
              </button>
            </div>

            <span className="hidden text-xs text-slate-500 lg:inline">
              {activeDeptMeta.name} · Changes sync automatically to{' '}
              <strong className="font-mono text-slate-800">{activeDept}</strong> portal
            </span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeDept}${activeListType === 'WL' ? ' WL' : ''} students...`}
              aria-label="Search students in current admission tab"
              className="w-64 rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
          </div>
        </div>

        {/* Inline Quick-Add Student Row */}
        {!isReadOnlyArchive && (
          <form
            onSubmit={handleQuickAdd}
            className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/30 px-4 py-3"
          >
            <span className="font-mono text-xs font-semibold text-[#1E3A8A]">
              + Add to {activeDept} {activeListType === 'WL' ? 'WL' : 'Regular'}:
            </span>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name of Student *"
              aria-label="New Student Name"
              className="min-w-[200px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
            <input
              type="text"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone Number * (e.g. +91 98470 12345)"
              aria-label="New Student Phone Number"
              className="w-52 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as AdmissionCategory)}
              aria-label="New Student Admission Category"
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            >
              <option value="Merit">Merit</option>
              <option value="Management">Management</option>
              <option value="NRI">NRI</option>
            </select>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add & Auto-Sync</span>
            </button>
            {addError && <span className="text-xs font-medium text-red-600">{addError}</span>}
          </form>
        )}

        {/* Excel-Like Spreadsheet Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="w-20 border-r border-slate-200 px-4 py-2.5 font-semibold">
                  Sl. No
                </th>
                <th className="border-r border-slate-200 px-4 py-2.5 font-semibold">
                  Name of Student
                </th>
                <th className="w-56 border-r border-slate-200 px-4 py-2.5 font-semibold">
                  Phone Number
                </th>
                <th className="w-52 border-r border-slate-200 px-4 py-2.5 font-semibold">
                  Admission Category
                </th>
                <th className="w-40 border-r border-slate-200 px-4 py-2.5 font-semibold">
                  Sync Target
                </th>
                <th className="w-32 px-4 py-2.5 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No records in{' '}
                    <strong className="font-mono text-slate-700">
                      {activeDept} {activeListType === 'WL' ? 'WL' : ''}
                    </strong>
                    . Use the inline row above to add a student.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu, idx) => (
                  <tr key={stu.id} className="group hover:bg-blue-50/30">
                    {/* Sl. No (auto-incremented per tab) */}
                    <td className="border-r border-slate-200 px-4 py-2 font-mono text-slate-500">
                      {idx + 1}
                    </td>

                    {/* Name of Student (Inline Editable) */}
                    <td className="border-r border-slate-200 px-2 py-1.5">
                      <input
                        type="text"
                        disabled={isReadOnlyArchive}
                        aria-label={`Student Name row ${idx + 1}`}
                        value={stu.name}
                        onChange={(e) =>
                          onUpdateStudentField(stu.id, {
                            name: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="w-full rounded px-2 py-1 font-medium text-slate-900 hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-[#1E3A8A] focus:outline-hidden"
                      />
                    </td>

                    {/* Phone Number (Inline Editable) */}
                    <td className="border-r border-slate-200 px-2 py-1.5">
                      <input
                        type="text"
                        disabled={isReadOnlyArchive}
                        aria-label={`Phone Number for ${stu.name}`}
                        value={stu.phone}
                        onChange={(e) =>
                          onUpdateStudentField(stu.id, {
                            phone: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="w-full rounded px-2 py-1 font-mono text-slate-700 hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-[#1E3A8A] focus:outline-hidden"
                      />
                    </td>

                    {/* Admission Category Dropdown (Merit, Management, NRI) */}
                    <td className="border-r border-slate-200 px-2 py-1.5">
                      <select
                        disabled={isReadOnlyArchive}
                        aria-label={`Admission Category for ${stu.name}`}
                        value={stu.category}
                        onChange={(e) =>
                          onUpdateStudentField(stu.id, {
                            category: e.target.value as AdmissionCategory,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="w-full rounded border border-transparent bg-transparent px-2 py-1 font-medium text-slate-800 hover:border-slate-300 hover:bg-white focus:border-[#1E3A8A] focus:bg-white focus:outline-hidden"
                      >
                        <option value="Merit">Merit</option>
                        <option value="Management">Management</option>
                        <option value="NRI">NRI</option>
                      </select>
                    </td>

                    {/* Sync Target Status */}
                    <td className="border-r border-slate-200 px-4 py-2 font-mono text-[11px] text-slate-600">
                      <span>{stu.department}</span>
                      <span className="mx-1 text-slate-300">·</span>
                      <span
                        className={
                          stu.listType === 'WL'
                            ? 'font-semibold text-amber-700'
                            : 'text-emerald-700'
                        }
                      >
                        {stu.listType === 'WL' ? 'WL' : 'Regular'}
                      </span>
                    </td>

                    {/* Actions (Delete with Confirmation Modal) */}
                    <td className="px-4 py-2 text-center">
                      <button
                        type="button"
                        disabled={isReadOnlyArchive}
                        onClick={() => setStudentPendingDelete(stu)}
                        aria-label={`Delete ${stu.name}`}
                        className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span>
              Active Tab:{' '}
              <strong className="font-mono text-slate-900">
                {activeDept} {activeListType === 'WL' ? 'WL' : 'Regular'}
              </strong>
            </span>
            <span>·</span>
            <span>
              Merit:{' '}
              <strong className="font-mono text-slate-900">
                {currentTabStudents.filter((s) => s.category === 'Merit').length}
              </strong>
            </span>
            <span>·</span>
            <span>
              Management:{' '}
              <strong className="font-mono text-slate-900">
                {currentTabStudents.filter((s) => s.category === 'Management').length}
              </strong>
            </span>
            <span>·</span>
            <span>
              NRI:{' '}
              <strong className="font-mono text-slate-900">
                {currentTabStudents.filter((s) => s.category === 'NRI').length}
              </strong>
            </span>
          </div>
          <div className="font-mono text-[11px] text-slate-500">
            Total across all 7 branches: {students.length} records
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {studentPendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-200 bg-red-50/60 px-5 py-4">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <h2 id="delete-confirm-title" className="text-sm font-semibold text-slate-900">
                Confirm Student Deletion
              </h2>
            </div>
            <div className="space-y-3 p-5 text-xs text-slate-600">
              <p>
                Are you sure you want to permanently remove{' '}
                <strong className="text-slate-900">{studentPendingDelete.name}</strong> from{' '}
                <strong className="font-mono text-slate-900">
                  {studentPendingDelete.department}{' '}
                  {studentPendingDelete.listType === 'WL' ? 'WL' : 'Regular'}
                </strong>
                ?
              </p>
              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
                Real-Time Sync Notice: Deleting this student in ADMISSION will immediately remove
                their record and academic scores from the{' '}
                <strong className="font-mono">{studentPendingDelete.department}</strong> Department
                Admin Page and Super Admin Dashboard.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setStudentPendingDelete(null)}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(studentPendingDelete.id);
                  setStudentPendingDelete(null);
                }}
                className="rounded-md bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
