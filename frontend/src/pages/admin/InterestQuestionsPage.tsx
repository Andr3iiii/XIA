import React, { useMemo, useState } from 'react';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import { Plus, Search } from 'lucide-react';
import { INTEREST_DOMAINS, INTEREST_DOMAIN_META } from '@/data/strands';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import type { InterestDomain, InterestQuestion, QuestionStatus } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const InterestQuestionsPage: React.FC = () => {
  const { user } = useAuth();
  const { interestQuestions, upsertInterestQuestion, deleteInterestQuestion } =
    useDemoData();
  const { notify } = useNotification();

  const [domainFilter, setDomainFilter] = useState<'all' | InterestDomain>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InterestQuestion | null>(null);
  const [form, setForm] = useState<InterestQuestion>({
    id: '',
    domain: 'science_research',
    statement: '',
    status: 'active',
    version: 'v1.0-proto',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return interestQuestions.filter((item) => {
      if (domainFilter !== 'all' && item.domain !== domainFilter) return false;
      if (q && !item.statement.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [interestQuestions, domainFilter, search]);

  const pagination = useTablePagination(filtered, 10);

  const openAdd = () => {
    setForm({
      id: `int-custom-${Date.now().toString().slice(-4)}`,
      domain: 'science_research',
      statement: '',
      status: 'active',
      version: 'v1.0-proto',
    });
    setModalOpen(true);
  };

  const openEdit = (item: InterestQuestion) => {
    setForm({ ...item });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.statement.trim()) return;
    upsertInterestQuestion(
      { ...form, statement: form.statement.trim() },
      user?.fullName ?? 'Master Admin'
    );
    setModalOpen(false);
    notify('Interest statement saved', {
      description: `Statement ${form.id} updated in local demo question bank.`,
      variant: 'success',
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteInterestQuestion(deleteTarget.id, user?.fullName ?? 'Master Admin');
    notify('Interest statement deleted', { description: deleteTarget.id, variant: 'warning' });
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interest Questions Bank"
        description="Manage 5-point Likert statements across the 7 career interest domains."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Interest Questions' },
        ]}
        actions={
          <Button size="sm" startDecorator={<Plus className="h-4 w-4" />} onClick={openAdd}>
            Add Statement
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
              placeholder="Search statement or ID..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as 'all' | InterestDomain)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Domains ({interestQuestions.length})</option>
            {INTEREST_DOMAINS.map((d) => (
              <option key={d} value={d}>
                {INTEREST_DOMAIN_META[d].label}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[24%] px-5 py-3">Item ID &amp; Domain</th>
                <th className="w-[50%] px-4 py-3">Likert Statement</th>
                <th className="w-[12%] px-4 py-3">Status</th>
                <th className="w-[14%] px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {pagination.paginatedItems.map((q) => (
                <tr key={q.id}>
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {q.id}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {INTEREST_DOMAIN_META[q.domain].shortLabel}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                    {q.statement}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={q.status}
                      tone={q.status === 'active' ? 'success' : 'neutral'}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(q)}
                        className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(q)}
                        className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
        />
      </SectionCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <ModalDialog variant="outlined" sx={{ maxWidth: 480, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Interest Statement Editor ({form.id})
          </DialogTitle>
          <DialogContent>
            <form id="int-q-form" onSubmit={handleSave} className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Interest Domain</label>
                  <select
                    value={form.domain}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, domain: e.target.value as InterestDomain }))
                    }
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    {INTEREST_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {INTEREST_DOMAIN_META[d].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as QuestionStatus }))
                    }
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Statement Text (1–5 Likert)</label>
                <textarea
                  required
                  rows={3}
                  value={form.statement}
                  onChange={(e) => setForm((f) => ({ ...f, statement: e.target.value }))}
                  placeholder="e.g., I enjoy investigating how scientific equipment operates."
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </form>
          </DialogContent>
          <DialogActions>
            <Button type="submit" form="int-q-form" size="sm">
              Save Statement
            </Button>
            <Button variant="plain" color="neutral" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete interest statement?"
        description={`Remove item ${deleteTarget?.id} from the Career Interest question bank?`}
        confirmLabel="Delete Statement"
        confirmColor="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
