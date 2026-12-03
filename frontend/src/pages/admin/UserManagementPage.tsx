import React, { useMemo, useState } from 'react';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import { Plus, Search } from 'lucide-react';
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

interface UserFormState {
  fullName: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  titleOrSection: string;
  status: AccountStatus;
}

const EMPTY_FORM: UserFormState = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  role: 'student',
  titleOrSection: 'Grade 10 - Einstein',
  status: 'active',
};

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const {
    users,
    createAccountAsync,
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (
        q &&
        !u.fullName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.username.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const pagination = useTablePagination(filtered, 10);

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
      status: target.status,
    });
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = form.fullName.trim();
    const trimmedUsername = form.username.trim();
    const trimmedEmail = form.email.trim().toLowerCase();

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

    const actor = currentUser?.fullName ?? 'Master Admin';
    const payload: UserFormState = {
      ...form,
      fullName: trimmedName,
      username: trimmedUsername,
      email: trimmedEmail,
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
        description="Create and manage accounts for Grade 10 students, guidance counselors, and master administrators."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'User Management' },
        ]}
        actions={
          <Button
            size="sm"
            startDecorator={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Create Account
          </Button>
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
              placeholder="Search name, username, or email..."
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
              description="Create a new Student, Counselor, or Admin account or adjust your filters."
              action={
                <Button size="sm" startDecorator={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                  Create Account
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[24%] px-5 py-3.5">User</th>
                  <th className="w-[15%] px-4 py-3.5">Username</th>
                  <th className="w-[13%] px-4 py-3.5">Role</th>
                  <th className="w-[19%] px-4 py-3.5">Section / Title</th>
                  <th className="w-[11%] px-4 py-3.5">Status</th>
                  <th className="w-[18%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pagination.paginatedItems.map((u) => (
                  <tr key={u.id} className="hover:bg-red-50/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-neutral-900">{u.fullName}</p>
                      <p className="text-xs font-mono text-neutral-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-neutral-600">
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
                    <td className="px-4 py-3.5 text-xs text-neutral-600">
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
              <div>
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
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Full Name</dt>
                  <dd className="font-medium text-neutral-900">{viewingUser.fullName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Username</dt>
                  <dd className="font-mono text-neutral-800">{viewingUser.username}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Email</dt>
                  <dd className="font-mono text-xs text-neutral-800">{viewingUser.email}</dd>
                </div>
                {viewingUser.studentId && (
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Student ID</dt>
                    <dd className="font-mono text-neutral-800">{viewingUser.studentId}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Role</dt>
                  <dd className="capitalize font-medium text-neutral-900">{viewingUser.role}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Status</dt>
                  <dd className="capitalize font-medium text-neutral-900">{viewingUser.status}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Section / Title</dt>
                  <dd className="text-neutral-800">{viewingUser.titleOrSection}</dd>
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
