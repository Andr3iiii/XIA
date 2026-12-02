import React, { useMemo, useRef, useState } from 'react';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import type { AptitudeDomain, AptitudeQuestion, QuestionStatus } from '@/types';
import {
  downloadAptitudeCsvTemplate,
  downloadAptitudeExcelTemplate,
  parseAptitudeQuestionnaireFile,
  type AptitudeImportResult,
} from '@/utils/import/aptitudeFileParser';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

interface QuestionFormState {
  id: string;
  domain: AptitudeDomain;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  difficulty: AptitudeQuestion['difficulty'];
  status: QuestionStatus;
  version: string;
}

const DEFAULT_FORM: QuestionFormState = {
  id: '',
  domain: 'numerical',
  prompt: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOptionId: 'a',
  difficulty: 'moderate',
  status: 'active',
  version: 'v1.0-proto',
};

export const AptitudeQuestionsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    aptitudeQuestions,
    upsertAptitudeQuestion,
    importAptitudeQuestions,
    deleteAptitudeQuestion,
  } = useDemoData();
  const { notify } = useNotification();

  const [domainFilter, setDomainFilter] = useState<'all' | AptitudeDomain>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<QuestionFormState>(DEFAULT_FORM);
  const [deleteTarget, setDeleteTarget] = useState<AptitudeQuestion | null>(null);

  // CSV / Excel Upload Modal State
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadMode, setUploadMode] = useState<'append' | 'replace'>('append');
  const [parseResult, setParseResult] = useState<AptitudeImportResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return aptitudeQuestions.filter((item) => {
      if (domainFilter !== 'all' && item.domain !== domainFilter) return false;
      if (q && !item.prompt.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [aptitudeQuestions, domainFilter, search]);

  const pagination = useTablePagination(filtered, 10);

  const openAdd = () => {
    setForm({
      ...DEFAULT_FORM,
      id: `apt-custom-${Date.now().toString().slice(-4)}`,
    });
    setModalOpen(true);
  };

  const openEdit = (item: AptitudeQuestion) => {
    setForm({
      id: item.id,
      domain: item.domain,
      prompt: item.prompt,
      optionA: item.options[0]?.text ?? '',
      optionB: item.options[1]?.text ?? '',
      optionC: item.options[2]?.text ?? '',
      optionD: item.options[3]?.text ?? '',
      correctOptionId: item.correctOptionId as 'a' | 'b' | 'c' | 'd',
      difficulty: item.difficulty,
      status: item.status,
      version: item.version,
    });
    setModalOpen(true);
  };

  const openUploadModal = () => {
    setUploadFileName('');
    setParseResult(null);
    setParseError(null);
    setUploadMode('append');
    setUploadOpen(true);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);
    setParseResult(null);

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['csv', 'xlsx', 'xls'].includes(ext)) {
      setParseError('Unsupported file format. Please upload a .csv, .xlsx, or .xls spreadsheet.');
      return;
    }

    try {
      setUploadFileName(file.name);
      const result = await parseAptitudeQuestionnaireFile(file);
      setParseResult(result);
    } catch {
      setParseError('Unable to read the uploaded file. Please verify it is a valid CSV or Excel spreadsheet.');
    }
  };

  const isCounselor = user?.role === 'counselor';
  const actorName = user?.fullName ?? (isCounselor ? 'Guidance Counselor' : 'Master Admin');

  const handleConfirmImport = () => {
    if (!parseResult || parseResult.questions.length === 0) return;
    importAptitudeQuestions(parseResult.questions, uploadMode, actorName);
    setUploadOpen(false);
    notify(`Imported ${parseResult.questions.length} aptitude question(s)`, {
      description:
        uploadMode === 'replace'
          ? 'Replaced the active demo question bank with your uploaded questionnaire.'
          : 'Appended uploaded questions to the Aptitude Questions Bank.',
      variant: 'success',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.prompt.trim()) return;
    const payload: AptitudeQuestion = {
      id: form.id,
      domain: form.domain,
      prompt: form.prompt.trim(),
      options: [
        { id: 'a', label: 'A', text: form.optionA.trim() },
        { id: 'b', label: 'B', text: form.optionB.trim() },
        { id: 'c', label: 'C', text: form.optionC.trim() },
        { id: 'd', label: 'D', text: form.optionD.trim() },
      ],
      correctOptionId: form.correctOptionId,
      difficulty: form.difficulty,
      status: form.status,
      version: form.version,
    };
    upsertAptitudeQuestion(payload, actorName);
    setModalOpen(false);
    notify('Aptitude question saved', {
      description: `Item ${payload.id} is synced with the Student Portal prototype assessment.`,
      variant: 'success',
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteAptitudeQuestion(deleteTarget.id, actorName);
    notify('Aptitude question deleted', { description: deleteTarget.id, variant: 'warning' });
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aptitude Questions Bank"
        description="Add, edit, archive, or bulk-upload test questionnaires via CSV or Excel spreadsheets."
        breadcrumbs={[
          isCounselor
            ? { label: 'Counselor Portal', to: '/counselor/dashboard' }
            : { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Aptitude Questions' },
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
            <Button size="sm" startDecorator={<Plus className="h-4 w-4" />} onClick={openAdd}>
              Add Question
            </Button>
          </div>
        }
      />

      <SectionCard noPadding>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 bg-neutral-50/50 px-6 py-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search question prompt or ID..."
              className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-10 pr-3.5 text-sm text-neutral-900 focus:border-red-600 focus:outline-none"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as 'all' | AptitudeDomain)}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-600 focus:outline-none"
          >
            <option value="all">All Domains ({aptitudeQuestions.length})</option>
            {APTITUDE_DOMAINS.map((d) => (
              <option key={d} value={d}>
                {APTITUDE_DOMAIN_META[d].label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<FileSpreadsheet className="h-5 w-5" />}
              title={
                aptitudeQuestions.length === 0
                  ? 'No Aptitude Questions Uploaded Yet'
                  : 'No matching questions found'
              }
              description={
                aptitudeQuestions.length === 0
                  ? 'Upload your test questionnaire CSV or Excel (.xlsx) file to populate the Aptitude Questions Bank.'
                  : 'Try adjusting your search query or domain filter.'
              }
              action={
                aptitudeQuestions.length === 0 ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      size="sm"
                      startDecorator={<Upload className="h-4 w-4" />}
                      onClick={openUploadModal}
                    >
                      Upload CSV / Excel Questionnaire
                    </Button>
                    <Button
                      size="sm"
                      variant="outlined"
                      color="neutral"
                      startDecorator={<Download className="h-4 w-4" />}
                      onClick={downloadAptitudeCsvTemplate}
                    >
                      Download CSV Template
                    </Button>
                  </div>
                ) : undefined
              }
            />
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[20%] px-5 py-3.5">Item ID &amp; Domain</th>
                <th className="w-[44%] px-4 py-3.5">Question Prompt</th>
                <th className="w-[12%] px-4 py-3.5">Answer Key</th>
                <th className="w-[12%] px-4 py-3.5">Status</th>
                <th className="w-[12%] px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {pagination.paginatedItems.map((q) => {
                const keyOpt = q.options.find((o) => o.id === q.correctOptionId);
                return (
                  <tr key={q.id} className="hover:bg-red-50/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-semibold text-neutral-900">{q.id}</p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {APTITUDE_DOMAIN_META[q.domain].shortLabel} • {q.difficulty}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs sm:text-sm text-neutral-800 line-clamp-2 leading-relaxed">
                        {q.prompt}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono text-emerald-700">
                      {keyOpt ? `${keyOpt.label}: ${keyOpt.text}` : q.correctOptionId}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        label={q.status}
                        tone={
                          q.status === 'active'
                            ? 'success'
                            : q.status === 'draft'
                            ? 'warning'
                            : 'neutral'
                        }
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(q)}
                          className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(q)}
                          className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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

      {/* Bulk Upload CSV / Excel Modal */}
      <Modal
        open={uploadOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setUploadOpen(false);
        }}
      >
        <ModalDialog
          variant="outlined"
          sx={{ maxWidth: 660, width: '94%', maxHeight: '90vh', overflow: 'auto' }}
        >
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Upload Aptitude Test Questionnaire (CSV / Excel)
          </DialogTitle>
          <DialogContent>
            <div className="space-y-4 pt-1">
              {/* Template Download Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="h-4 w-4 text-red-700 shrink-0" />
                  <div className="text-xs">
                    <p className="font-semibold text-neutral-900">
                      Download Properly Formatted Template (6 Domains Included)
                    </p>
                    <p className="text-neutral-500">
                      Columns: Question ID, Aptitude Domain, Question Prompt, Choice A–D, Correct Answer, Difficulty, Status
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    startDecorator={<Download className="h-3.5 w-3.5" />}
                    onClick={downloadAptitudeCsvTemplate}
                  >
                    CSV
                  </Button>
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    startDecorator={<Download className="h-3.5 w-3.5" />}
                    onClick={downloadAptitudeExcelTemplate}
                  >
                    Excel (.xlsx)
                  </Button>
                </div>
              </div>

              {/* Dropzone / File Picker */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className="cursor-pointer rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50/70 px-6 py-8 text-center hover:border-red-400 hover:bg-red-50/30 transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    void handleFileSelected(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-neutral-900">
                  {uploadFileName || 'Click to browse or drag & drop questionnaire file'}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Supports <span className="font-mono">.csv</span>,{' '}
                  <span className="font-mono">.xlsx</span>, and{' '}
                  <span className="font-mono">.xls</span> spreadsheets
                </p>
              </div>

              {/* Import Mode Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-neutral-700">Import Behavior:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUploadMode('append')}
                    className={`rounded-md border px-3 py-1.5 font-medium transition-colors ${
                      uploadMode === 'append'
                        ? 'border-red-700 bg-red-50 text-red-800'
                        : 'border-neutral-200 bg-white text-neutral-600'
                    }`}
                  >
                    Append to Existing Bank
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadMode('replace')}
                    className={`rounded-md border px-3 py-1.5 font-medium transition-colors ${
                      uploadMode === 'replace'
                        ? 'border-red-700 bg-red-50 text-red-800'
                        : 'border-neutral-200 bg-white text-neutral-600'
                    }`}
                  >
                    Replace Existing Bank
                  </button>
                </div>
              </div>

              {parseError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Live Parse Preview */}
              {parseResult && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-medium text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {parseResult.questions.length} valid question(s) ready
                    </span>
                    {parseResult.errors.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 font-medium text-amber-800">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {parseResult.errors.length} row(s) skipped due to errors
                      </span>
                    )}
                  </div>

                  {parseResult.errors.length > 0 && (
                    <div className="max-h-28 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 space-y-1">
                      {parseResult.errors.map((err, i) => (
                        <p key={i}>
                          <strong>Row {err.rowNumber}:</strong> {err.message}
                        </p>
                      ))}
                    </div>
                  )}

                  {parseResult.questions.length > 0 && (
                    <div className="max-h-52 overflow-auto rounded-lg border border-neutral-200">
                        <table className="w-full table-fixed text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase tracking-wider text-neutral-500">
                            <th className="w-[24%] px-3 py-2">Domain</th>
                            <th className="w-[62%] px-3 py-2">Prompt</th>
                            <th className="w-[14%] px-3 py-2 text-right">Key</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {parseResult.questions.slice(0, 10).map((q) => (
                            <tr key={q.id}>
                              <td className="px-3 py-2 font-medium whitespace-nowrap">
                                {APTITUDE_DOMAIN_META[q.domain].shortLabel}
                              </td>
                              <td className="px-3 py-2 text-neutral-700 line-clamp-1">
                                {q.prompt}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700 uppercase">
                                {q.correctOptionId}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {parseResult.questions.length > 10 && (
                        <p className="px-3 py-2 text-[11px] text-neutral-500 bg-neutral-50 border-t border-neutral-100">
                          + {parseResult.questions.length - 10} more question(s) will be imported.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
          <DialogActions>
            <Button
              size="sm"
              disabled={!parseResult || parseResult.questions.length === 0}
              startDecorator={<Upload className="h-3.5 w-3.5" />}
              onClick={handleConfirmImport}
            >
              Import {parseResult?.questions.length ?? 0} Question(s)
            </Button>
            <Button variant="plain" color="neutral" size="sm" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      {/* Add/Edit Single Question Modal */}
      <Modal
        open={modalOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setModalOpen(false);
        }}
      >
        <ModalDialog
          variant="outlined"
          sx={{ maxWidth: 560, width: '94%', maxHeight: '90vh', overflow: 'auto' }}
        >
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Aptitude Question Editor ({form.id})
          </DialogTitle>
          <DialogContent>
            <form id="apt-q-form" onSubmit={handleSave} className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Domain</label>
                  <select
                    value={form.domain}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, domain: e.target.value as AptitudeDomain }))
                    }
                    className="w-full rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {APTITUDE_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {APTITUDE_DOMAIN_META[d].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Difficulty</label>
                  <select
                    value={form.difficulty}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        difficulty: e.target.value as AptitudeQuestion['difficulty'],
                      }))
                    }
                    className="w-full rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="foundational">Foundational</option>
                    <option value="moderate">Moderate</option>
                    <option value="challenging">Challenging</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as QuestionStatus }))
                    }
                    className="w-full rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Question Prompt</label>
                <textarea
                  required
                  rows={3}
                  value={form.prompt}
                  onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
                  className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-xs sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                  const key = `option${letter}` as 'optionA' | 'optionB' | 'optionC' | 'optionD';
                  return (
                    <div key={letter}>
                      <label className="block text-xs font-medium mb-1">Choice {letter}</label>
                      <input
                        required
                        type="text"
                        value={form[key]}
                        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                        className="w-full rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Correct Answer Choice</label>
                <select
                  value={form.correctOptionId}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      correctOptionId: e.target.value as 'a' | 'b' | 'c' | 'd',
                    }))
                  }
                  className="w-full sm:w-44 rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="a">Choice A</option>
                  <option value="b">Choice B</option>
                  <option value="c">Choice C</option>
                  <option value="d">Choice D</option>
                </select>
              </div>
            </form>
          </DialogContent>
          <DialogActions>
            <Button type="submit" form="apt-q-form" size="sm">
              Save Question
            </Button>
            <Button variant="plain" color="neutral" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete aptitude question?"
        description={`Remove item ${deleteTarget?.id} from the Phase 1 demo question bank?`}
        confirmLabel="Delete Item"
        confirmColor="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
