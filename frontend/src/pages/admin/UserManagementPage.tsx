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
  password: 'demo123',
  role: 'student',
  titleOrSection: 'Grade 10 - Einstein',
  status: 'active',
};

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { users, createDemoUser, updateDemoUser, toggleDemoUserStatus } = useDemoData();
  const { notify } = useNotification();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<DemoUser | null>(null);
  const [viewingUser, setViewingUser] = useState<DemoUser | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);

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
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (target: DemoUser) => {
    setEditingUser(target);
    setForm({
      fullName: target.fullName,
      username: target.username,
      email: target.email,
      password: target.password,
      role: target.role,
      titleOrSection: target.titleOrSection,
      status: target.status,
    });
    setFormOpen(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.username.trim()) return;
    const actor = currentUser?.fullName ?? 'Master Admin';

    if (editingUser) {
      updateDemoUser(editingUser.id, form, actor);
      notify('Demo account updated', {
        description: `Saved changes for ${form.fullName}.`,
        variant: 'success',
      });
    } else {
      createDemoUser(form, actor);
      notify('Demo account created', {
        description: `${form.fullName} (${form.role}) can now sign in via the unified login page.`,
        variant: 'success',
      });
    }
    setFormOpen(false);
  };

  const handleToggleStatus = (target: DemoUser) => {
    if (target.id === currentUser?.id) {
      notify('Cannot deactivate active admin session', {
        description: 'You cannot deactivate the account currently signed in.',
        variant: 'warning',
      });
      return;
    }
    toggleDemoUserStatus(target.id, currentUser?.fullName ?? 'Master Admin');
    notify(
      target.status === 'active' ? 'Demo account deactivated' : 'Demo account activated',
      { description: target.fullName, variant: 'info' }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage simulated Phase 1 demo accounts for students, guidance counselors, and master administrators."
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
            Create Demo User
          </Button>
        }
      />

      <SectionCard noPadding>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 dark:border-slate-800 p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username, or email..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Roles</option>
            <option value="student">Student</option>
            <option value="counselor">Counselor</option>
            <option value="admin">Master Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching users"
              description="Adjust your search or role filters to view demo accounts."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[24%] px-5 py-3">User</th>
                  <th className="w-[16%] px-4 py-3">Username</th>
                  <th className="w-[13%] px-4 py-3">Role</th>
                  <th className="w-[21%] px-4 py-3">Section / Title</th>
                  <th className="w-[12%] px-4 py-3">Status</th>
                  <th className="w-[14%] px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {pagination.paginatedItems.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {u.fullName}
                      </p>
                      <p className="text-xs font-mono text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {u.username}
                    </td>
                    <td className="px-4 py-3">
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
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {u.titleOrSection}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={u.status === 'active' ? 'Active' : 'Inactive'}
                        tone={u.status === 'active' ? 'success' : 'danger'}
                      />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingUser(u)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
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
      <Modal open={formOpen} onClose={() => setFormOpen(false)}>
        <ModalDialog variant="outlined" sx={{ maxWidth: 480, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            {editingUser ? 'Edit Demo User Account' : 'Create Demo User Account'}
          </DialogTitle>
          <DialogContent>
            <form id="demo-user-form" onSubmit={handleSubmitForm} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Username
                  </label>
                  <input
                    required
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="student">Student</option>
                    <option value="counselor">Guidance Counselor</option>
                    <option value="admin">Master Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Demo Password
                  </label>
                  <input
                    required
                    type="text"
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Title or Section
                </label>
                <input
                  required
                  type="text"
                  value={form.titleOrSection}
                  onChange={(e) => setForm((f) => ({ ...f, titleOrSection: e.target.value }))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </form>
          </DialogContent>
          <DialogActions>
            <Button type="submit" form="demo-user-form" size="sm">
              {editingUser ? 'Save Changes' : 'Create User'}
            </Button>
            <Button variant="plain" color="neutral" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      {/* View User Modal */}
      <Modal open={Boolean(viewingUser)} onClose={() => setViewingUser(null)}>
        <ModalDialog variant="outlined" sx={{ maxWidth: 420, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Demo Account Details
          </DialogTitle>
          <DialogContent>
            {viewingUser && (
              <dl className="space-y-2.5 text-xs sm:text-sm pt-1">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Full Name</dt>
                  <dd className="font-medium">{viewingUser.fullName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Username</dt>
                  <dd className="font-mono">{viewingUser.username}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-mono text-xs">{viewingUser.email}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Role</dt>
                  <dd className="capitalize font-medium">{viewingUser.role}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="capitalize font-medium">{viewingUser.status}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Section / Title</dt>
                  <dd>{viewingUser.titleOrSection}</dd>
                </div>
              </dl>
            )}
          </DialogContent>
          <DialogActions>
            <Button size="sm" variant="plain" onClick={() => setViewingUser(null)}>
              Close
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
};
