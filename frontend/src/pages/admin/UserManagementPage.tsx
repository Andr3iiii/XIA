import React, { useMemo, useRef, useState } from 'react';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { ApiError } from '@/services/api/apiClient';
import type { AccountStatus, DemoUser, UserRole } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';
import {
  downloadStudentDirectoryCsvTemplate,
  downloadStudentDirectoryExcelTemplate,
  parseUserDirectoryFile,
  type DirectoryImportRowError,
  type ParsedDirectoryUserRow,
} from '@/utils/import/userDirectoryFileParser';

interface UserFormState {
  fullName: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  titleOrSection: string;
  studentId: string;
  status: AccountStatus;
}

const EMPTY_FORM: UserFormState = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  role: 'student',
  titleOrSection: 'Grade 10 - Einstein',
  studentId: '',
  status: 'active',
};

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const {
    users,
    createAccountAsync,
    bulkImportAccountsAsync,
    updateAccountAsync,
    toggleAccountStatusAsync,
  } = useDemoData();
  const { notify } = useNotification();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<DemoUser | null>(null);
  const [viewingUser, setViewingUser] = useState<DemoUser | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Bulk CSV / Excel Upload Modal State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedDirectoryUserRow[]>([]);
  const [parseErrors, setParseErrors] = useState<DirectoryImportRowError[]>([]);
  const [totalFileRows, setTotalFileRows] = useState<number>(0);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (
        q &&
        !u.fullName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.username.toLowerCase().includes(q) &&
        !(u.studentId ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const pagination = useTablePagination(filtered, 10);
  const previewPagination = useTablePagination(parsedRows, 10);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormError(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (target: DemoUser) => {
    setEditingUser(target);
    setFormError(null);
    setForm({
      fullName: target.fullName,
      username: target.username,
      email: target.email,
      password: '',
      role: target.role,
      titleOrSection: target.titleOrSection,
      studentId: target.studentId ?? '',
      status: target.status,
    });
    setFormOpen(true);
  };

  const openUploadModal = () => {
    setUploadedFileName('');
    setParsedRows([]);
    setParseErrors([]);
    setTotalFileRows(0);
    setImportError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setUploadOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    setImportError(null);
    setUploadedFileName(file.name);
    try {
      const result = await parseUserDirectoryFile(file, users);
      setParsedRows(result.rows);
      setParseErrors(result.errors);
      setTotalFileRows(result.totalRows);
      previewPagination.setPage(1);
    } catch (err) {
      setParsedRows([]);
      setParseErrors([
        {
          rowNumber: 1,
          message:
            err instanceof Error
              ? err.message
              : 'Unable to parse file. Please upload a valid .csv or .xlsx template.',
        },
      ]);
      setTotalFileRows(0);
    } finally {
      setIsParsing(false);
    }
  };

  const handleRemovePreviewRow = (rowNumber: number) => {
    setParsedRows((prev) => prev.filter((row) => row.rowNumber !== rowNumber));
  };

  const handleConfirmBulkImport = async () => {
    if (parsedRows.length === 0) return;
    setIsImporting(true);
    setImportError(null);
    const actor = currentUser?.fullName ?? 'Master Admin';
    try {
      const result = await bulkImportAccountsAsync(parsedRows, actor);
      notify('Student directory imported', {
        description:
          result.skippedCount > 0
            ? `Created ${result.createdCount} account(s). Skipped ${result.skippedCount} duplicate/invalid row(s).`
            : `Created ${result.createdCount} account(s). Students can sign in with their email and ID number.`,
        variant: result.createdCount > 0 ? 'success' : 'warning',
      });
      setUploadOpen(false);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to import student directory. Please try again.';
      setImportError(msg);
    } finally {
      setIsImporting(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = form.fullName.trim();
    const trimmedUsername = form.username.trim();
    const trimmedEmail = form.email.trim().toLowerCase();
    const trimmedStudentId = form.studentId.trim();

    if (!trimmedName || !trimmedEmail || !trimmedUsername) {
      setFormError('Complete all required fields.');
      return;
    }

    if (!editingUser && form.password.length < 4) {
      setFormError('Password must be at least 4 characters.');
      return;
    }

    if (editingUser && form.password.trim() && form.password.length < 4) {
      setFormError('New password must be at least 4 characters.');
      return;
    }

    const duplicate = users.find(
      (u) =>
        u.id !== editingUser?.id &&
        (u.username.toLowerCase() === trimmedUsername.toLowerCase() ||
          u.email.toLowerCase() === trimmedEmail)
    );
    if (duplicate) {
      setFormError('Another account already uses that username or email.');
      return;
    }

    if (form.role === 'student' && trimmedStudentId) {
      const duplicateId = users.find(
        (u) =>
          u.id !== editingUser?.id &&
          (u.studentId ?? '').toLowerCase() === trimmedStudentId.toLowerCase()
      );
      if (duplicateId) {
        setFormError('Another student account already uses that ID Number.');
        return;
      }
    }

    const actor = currentUser?.fullName ?? 'Master Admin';
    const payload = {
      ...form,
      fullName: trimmedName,
      username: trimmedUsername,
      email: trimmedEmail,
      studentId: form.role === 'student' && trimmedStudentId ? trimmedStudentId : undefined,
    };

    setIsSaving(true);
    try {
      if (editingUser) {
        await updateAccountAsync(
          editingUser.id,
          {
            ...payload,
            password: payload.password.trim() ? payload.password : undefined,
          },
          actor
        );
        notify('Account updated', {
          description: `Saved changes for ${payload.fullName}.`,
          variant: 'success',
        });
      } else {
        await createAccountAsync(payload, actor);
        notify('Account created', {
          description: `${payload.fullName} (${payload.role}) can now sign in from any device.`,
          variant: 'success',
        });
      }
      setFormOpen(false);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to save account.';
      setFormError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (target: DemoUser) => {
    if (target.id === currentUser?.id) {
      notify('Cannot deactivate active admin session', {
        description: 'You cannot deactivate the account currently signed in.',
        variant: 'warning',
      });
      return;
    }
    try {
      await toggleAccountStatusAsync(target.id, currentUser?.fullName ?? 'Master Admin');
      notify(
        target.status === 'active' ? 'Account deactivated' : 'Account activated',
        { description: target.fullName, variant: 'info' }
      );
    } catch (err) {
      notify('Failed to update status', {
        description: err instanceof ApiError ? err.message : 'Server error.',
        variant: 'warning',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Create individual accounts or bulk-upload the Grade 10 student directory via CSV / Excel."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'User Management' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<Upload className="h-4 w-4" />}
              onClick={openUploadModal}
            >
              Upload CSV / Excel
            </Button>
            <Button
              size="sm"
              startDecorator={<Plus className="h-4 w-4" />}
              onClick={openCreateModal}
            >
              Create Account
            </Button>
          </div>
        }
      />

      <SectionCard noPadding>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 bg-neutral-50/50 px-6 py-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username, email, or ID number..."
              className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-9 pr-3 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-700 focus:outline-none"
          >
            <option value="all">All Roles</option>
            <option value="student">Student</option>
            <option value="counselor">Counselor</option>
            <option value="admin">Master Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-700 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No matching user accounts"
              description="Upload a Student Directory CSV/Excel file or create an account manually."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    startDecorator={<Upload className="h-4 w-4" />}
                    onClick={openUploadModal}
                  >
                    Upload CSV / Excel
                  </Button>
                  <Button
                    size="sm"
                    startDecorator={<Plus className="h-4 w-4" />}
                    onClick={openCreateModal}
                  >
                    Create Account
                  </Button>
                </div>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[24%] px-5 py-3.5">User</th>
                  <th className="w-[18%] px-4 py-3.5">Username</th>
                  <th className="w-[12%] px-4 py-3.5">Role</th>
                  <th className="w-[18%] px-4 py-3.5">Section</th>
                  <th className="w-[10%] px-4 py-3.5">Status</th>
                  <th className="w-[18%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pagination.paginatedItems.map((u) => (
                  <tr key={u.id} className="hover:bg-red-50/30 transition-colors">
                    <td className="px-5 py-3.5 break-words">
                      <p className="font-semibold text-neutral-900">{u.fullName}</p>
                      <p className="text-xs font-mono text-neutral-500 break-all">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-neutral-600 break-all">
                      {u.username}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        label={
                          u.role === 'admin'
                            ? 'Master Admin'
                            : u.role === 'counselor'
                            ? 'Counselor'
                            : 'Student'
                        }
                        tone={
                          u.role === 'admin'
                            ? 'indigo'
                            : u.role === 'counselor'
                            ? 'primary'
                            : 'neutral'
                        }
                      />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-neutral-600 break-words">
                      {u.titleOrSection}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        label={u.status === 'active' ? 'Active' : 'Inactive'}
                        tone={u.status === 'active' ? 'success' : 'danger'}
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingUser(u)}
                          className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          {u.status === 'active' ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <TablePagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
        />
      </SectionCard>

      {/* Bulk Upload Student Directory Modal (CSV / Excel) */}
      <Modal
        open={uploadOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setUploadOpen(false);
        }}
      >
        <ModalDialog
          variant="outlined"
          sx={{ maxWidth: 980, width: '96%', maxHeight: '92vh', overflow: 'auto', p: 3 }}
        >
          <DialogTitle sx={{ fontSize: '1.1rem', fontWeight: 700, mb: 0.5 }}>
            Upload Student Directory (CSV / Excel)
          </DialogTitle>
          <DialogContent>
            <div className="space-y-5 pt-2">
              {/* Step 1: Download Spacious Template + Clear Format Example */}
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-red-50 border border-red-100 p-2 shrink-0">
                      <FileSpreadsheet className="h-4 w-4 text-red-700" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">
                        Step 1: Download &amp; Fill Out the Template
                      </p>
                      <p className="text-xs text-neutral-600 mt-0.5">
                        Use <span className="font-semibold text-neutral-800">Excel (.xlsx)</span> for pre-sized columns and spacing, or download the plain CSV version.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="soft"
                      color="danger"
                      startDecorator={<Download className="h-3.5 w-3.5" />}
                      onClick={downloadStudentDirectoryExcelTemplate}
                    >
                      Excel Template (.xlsx)
                    </Button>
                    <Button
                      size="sm"
                      variant="outlined"
                      color="neutral"
                      startDecorator={<Download className="h-3.5 w-3.5" />}
                      onClick={downloadStudentDirectoryCsvTemplate}
                    >
                      CSV Template
                    </Button>
                  </div>
                </div>

                {/* Clear Visual Column Reference */}
                <div className="rounded-lg border border-neutral-200 bg-white overflow-x-auto">
                  <table className="w-full table-fixed text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        <th className="w-[21%] px-3.5 py-2.5">User</th>
                        <th className="w-[26%] px-3.5 py-2.5">Email (Username)</th>
                        <th className="w-[16%] px-3.5 py-2.5">ID Number (Pass)</th>
                        <th className="w-[10%] px-3.5 py-2.5">Role</th>
                        <th className="w-[17%] px-3.5 py-2.5">Section</th>
                        <th className="w-[10%] px-3.5 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs text-neutral-700">
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-neutral-900">Maria Clara Santos</td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-neutral-700 break-all">
                          maria.santos@unc.edu.ph
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] font-medium text-neutral-900">
                          22-37962
                        </td>
                        <td className="px-3.5 py-2.5">Student</td>
                        <td className="px-3.5 py-2.5">Grade 10 - Einstein</td>
                        <td className="px-3.5 py-2.5">Active</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Automatic Credentials Summary Pills */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-amber-900">
                  <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium">
                    Login Username = Email
                  </span>
                  <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium">
                    Initial Password = ID Number (Format: School Year - Student No., e.g., 22-37962)
                  </span>
                </div>
              </div>

              {/* Step 2: File Picker */}
              <div className="rounded-xl border-2 border-dashed border-neutral-300 bg-white px-6 py-6 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                  id="student-directory-upload-input"
                />
                <div className="flex flex-col items-center gap-2.5">
                  <Upload className="h-5 w-5 text-red-700" />
                  <p className="text-sm font-semibold text-neutral-900">
                    {uploadedFileName
                      ? `Selected file: ${uploadedFileName}`
                      : 'Step 2: Select Your Completed CSV or Excel (.xlsx) File'}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Supports .xlsx, .xls, and .csv files. Review all parsed accounts below before importing.
                  </p>
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    loading={isParsing}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploadedFileName ? 'Choose Another File' : 'Select CSV / Excel File'}
                  </Button>
                </div>
              </div>

              {importError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  {importError}
                </div>
              )}

              {/* Parse Summary */}
              {uploadedFileName && !isParsing && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {parsedRows.length} valid account(s) ready to import
                  </span>
                  {parseErrors.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 font-medium text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {parseErrors.length} row(s) skipped due to errors
                    </span>
                  )}
                  <span className="text-neutral-500">Total rows scanned: {totalFileRows}</span>
                </div>
              )}

              {/* Row Validation Errors */}
              {parseErrors.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5">
                  <p className="text-xs font-semibold text-red-800 mb-2">
                    Skipped Rows ({parseErrors.length})
                  </p>
                  <ul className="max-h-32 overflow-y-auto space-y-1.5 text-xs text-red-700">
                    {parseErrors.map((err, index) => (
                      <li key={`${err.rowNumber}-${index}`}>
                        <span className="font-mono font-semibold">Row {err.rowNumber}:</span>{' '}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Preview Table (Same 6-column format as User Management) */}
              {parsedRows.length > 0 && (
                <div className="rounded-xl border border-neutral-200 overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full table-fixed text-left border-collapse min-w-[740px]">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                          <th className="w-[24%] px-4 py-3.5">User</th>
                          <th className="w-[26%] px-4 py-3.5">Username</th>
                          <th className="w-[11%] px-3 py-3.5">Role</th>
                          <th className="w-[17%] px-3 py-3.5">Section</th>
                          <th className="w-[10%] px-3 py-3.5">Status</th>
                          <th className="w-[12%] px-4 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 text-sm">
                        {previewPagination.paginatedItems.map((row) => (
                          <tr key={`${row.rowNumber}-${row.email}`} className="hover:bg-red-50/20">
                            <td className="px-4 py-3.5 break-words">
                              <p className="font-semibold text-neutral-900">{row.fullName}</p>
                              <p className="font-mono text-xs text-neutral-500 break-all mt-0.5">
                                {row.email}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-neutral-700 break-all">
                              <p>{row.username}</p>
                              <span className="inline-block mt-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-600">
                                Pass / ID: {row.idNumber}
                              </span>
                            </td>
                            <td className="px-3 py-3.5">
                              <StatusBadge
                                label={
                                  row.role === 'admin'
                                    ? 'Master Admin'
                                    : row.role === 'counselor'
                                    ? 'Counselor'
                                    : 'Student'
                                }
                                tone={
                                  row.role === 'admin'
                                    ? 'indigo'
                                    : row.role === 'counselor'
                                    ? 'primary'
                                    : 'neutral'
                                }
                              />
                            </td>
                            <td className="px-3 py-3.5 text-xs text-neutral-700 break-words">
                              {row.titleOrSection}
                            </td>
                            <td className="px-3 py-3.5">
                              <StatusBadge
                                label={row.status === 'active' ? 'Active' : 'Inactive'}
                                tone={row.status === 'active' ? 'success' : 'danger'}
                              />
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemovePreviewRow(row.rowNumber)}
                                className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <TablePagination
                    page={previewPagination.page}
                    totalPages={previewPagination.totalPages}
                    totalItems={previewPagination.totalItems}
                    pageSize={previewPagination.pageSize}
                    onPageChange={previewPagination.setPage}
                  />
                </div>
              )}
            </div>
          </DialogContent>
          <DialogActions sx={{ pt: 2 }}>
            <Button
              size="sm"
              disabled={parsedRows.length === 0 || isParsing}
              loading={isImporting}
              onClick={handleConfirmBulkImport}
            >
              Import {parsedRows.length} Account{parsedRows.length === 1 ? '' : 's'}
            </Button>
            <Button
              variant="plain"
              color="neutral"
              size="sm"
              disabled={isImporting}
              onClick={() => setUploadOpen(false)}
            >
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setFormOpen(false);
        }}
      >
        <ModalDialog variant="outlined" sx={{ maxWidth: 480, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            {editingUser ? 'Edit Account' : 'Create Account'}
          </DialogTitle>
          <DialogContent>
            <form id="user-account-form" onSubmit={handleSubmitForm} className="space-y-3 pt-1">
              {formError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Username *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Role *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setForm((f) => ({
                        ...f,
                        role: nextRole,
                        titleOrSection:
                          nextRole === 'student'
                            ? 'Grade 10 - Einstein'
                            : nextRole === 'counselor'
                            ? 'Guidance Counselor'
                            : 'System Administrator',
                      }));
                    }}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                  >
                    <option value="student">Student</option>
                    <option value="counselor">Guidance Counselor</option>
                    <option value="admin">Master Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {editingUser ? 'New Password (Optional)' : 'Password *'}
                  </label>
                  <input
                    required={!editingUser}
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder={editingUser ? 'Leave blank to keep current' : 'Min. 4 characters'}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-mono text-neutral-900 focus:border-red-700 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={form.role === 'student' ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {form.role === 'student' ? 'Grade 10 Section *' : 'Title / Position *'}
                  </label>
                  {form.role === 'student' ? (
                    <select
                      value={form.titleOrSection}
                      onChange={(e) => setForm((f) => ({ ...f, titleOrSection: e.target.value }))}
                      className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                    >
                      <option value="Grade 10 - Einstein">Grade 10 - Einstein</option>
                      <option value="Grade 10 - Newton">Grade 10 - Newton</option>
                      <option value="Grade 10 - Rizal">Grade 10 - Rizal</option>
                    </select>
                  ) : (
                    <input
                      required
                      type="text"
                      value={form.titleOrSection}
                      onChange={(e) => setForm((f) => ({ ...f, titleOrSection: e.target.value }))}
                      className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                    />
                  )}
                </div>
                {form.role === 'student' && !editingUser && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      ID Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.studentId}
                      onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
                      placeholder="e.g., 22-37962"
                      className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-mono text-neutral-900 focus:border-red-700 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </form>
          </DialogContent>
          <DialogActions>
            <Button type="submit" form="user-account-form" size="sm" loading={isSaving}>
              {editingUser ? 'Save Changes' : 'Create Account'}
            </Button>
            <Button variant="plain" color="neutral" size="sm" onClick={() => setFormOpen(false)}>
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      {/* View User Modal */}
      <Modal
        open={Boolean(viewingUser)}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setViewingUser(null);
        }}
      >
        <ModalDialog variant="outlined" sx={{ maxWidth: 420, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Account Details
          </DialogTitle>
          <DialogContent>
            {viewingUser && (
              <dl className="space-y-2.5 text-xs sm:text-sm pt-1">
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Full Name</dt>
                  <dd className="font-medium text-neutral-900 text-right">{viewingUser.fullName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Username</dt>
                  <dd className="font-mono text-neutral-800 text-right break-all">{viewingUser.username}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Email</dt>
                  <dd className="font-mono text-xs text-neutral-800 text-right break-all">{viewingUser.email}</dd>
                </div>
                {viewingUser.studentId && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-500 shrink-0">Student ID</dt>
                    <dd className="font-mono text-neutral-800 text-right">{viewingUser.studentId}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Role</dt>
                  <dd className="capitalize font-medium text-neutral-900 text-right">{viewingUser.role}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Status</dt>
                  <dd className="capitalize font-medium text-neutral-900 text-right">{viewingUser.status}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Section</dt>
                  <dd className="text-neutral-800 text-right">{viewingUser.titleOrSection}</dd>
                </div>
              </dl>
            )}
          </DialogContent>
          <DialogActions>
            <Button size="sm" variant="plain" onClick={() => setViewingUser(null)}>
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
};
