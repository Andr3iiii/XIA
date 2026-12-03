import React, { useMemo, useState } from 'react';
import Button from '@mui/joy/Button';
import Switch from '@mui/joy/Switch';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import {
  CheckCircle2,
  ClipboardList,
  Gauge,
  Play,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import { BOT_PERSONAS } from '@/data/botStudents';
import { PATHWAY_OPTIONS } from '@/data/pathways';
import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import type { StudentRecord } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { getAssessmentStatusBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const BotTesterPage: React.FC = () => {
  const { user } = useAuth();
  const {
    students,
    aptitudeQuestions,
    runBotExamBatch,
    resetBotAssessments,
    ensure100ItemAptitudeBank,
  } = useDemoData();
  const { notify } = useNotification();

  const [simulateFatigue, setSimulateFatigue] = useState(true);
  const [simulateCarelessSlips, setSimulateCarelessSlips] = useState(true);
  const [runNonce, setRunNonce] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const [lastMetrics, setLastMetrics] = useState<{
    botsProcessed: number;
    totalAnswers: number;
    durationMs: number;
  } | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [inspectBot, setInspectBot] = useState<StudentRecord | null>(null);

  const activeItemCount = useMemo(
    () => aptitudeQuestions.filter((q) => q.status === 'active').length,
    [aptitudeQuestions]
  );

  const botRows = useMemo(() => {
    return BOT_PERSONAS.map((persona) => {
      const record = students.find((s) => s.studentId === persona.studentId);
      const rec = record ? generateMockRecommendation(record) : null;
      return { persona, record, rec };
    });
  }, [students]);

  const botPagination = useTablePagination(botRows, 10);
  const completedBots = botRows.filter((b) => b.record?.aptitudeStatus === 'completed').length;
  const meanBotScore = useMemo(() => {
    const completed = botRows.filter((b) => b.record?.aptitudeResult);
    if (!completed.length) return 0;
    const total = completed.reduce(
      (sum, b) => sum + (b.record?.aptitudeResult?.overallPercentage ?? 0),
      0
    );
    return Math.round(total / completed.length);
  }, [botRows]);

  const handleLoad100Items = () => {
    const total = ensure100ItemAptitudeBank(user?.fullName ?? 'Master Admin');
    notify(`100-item aptitude test bank ready`, {
      description: `Active Aptitude Questions Bank now has ${total} balanced items across 6 domains.`,
      variant: 'success',
    });
  };

  const handleRunAllBots = async () => {
    setIsRunning(true);
    const nextNonce = runNonce + 1;
    setRunNonce(nextNonce);

    // Short visual tick so the button loading state is visible while executing batch
    await new Promise((resolve) => window.setTimeout(resolve, 250));

    const metrics = runBotExamBatch(
      BOT_PERSONAS.map((b) => b.studentId),
      { simulateFatigue, simulateCarelessSlips, runNonce: nextNonce },
      user?.fullName ?? 'Master Admin'
    );
    setLastMetrics(metrics);
    setIsRunning(false);

    notify(`All ${BOT_PERSONAS.length} Grade 10 test bots completed the exam`, {
      description: `Processed ${metrics.totalAnswers.toLocaleString()} aptitude responses (${activeItemCount} items × ${BOT_PERSONAS.length} bots) in ${metrics.durationMs}ms.`,
      variant: 'success',
    });
  };

  const handleRunSingleBot = (studentId: string, name: string) => {
    const nextNonce = runNonce + 1;
    setRunNonce(nextNonce);
    const metrics = runBotExamBatch(
      [studentId],
      { simulateFatigue, simulateCarelessSlips, runNonce: nextNonce },
      user?.fullName ?? 'Master Admin'
    );
    setLastMetrics(metrics);
    notify(`${name} finished the exam`, {
      description: `Submitted ${activeItemCount} aptitude items, career interests, and pathway choices.`,
      variant: 'success',
    });
  };

  const handleConfirmReset = () => {
    setResetConfirmOpen(false);
    resetBotAssessments(user?.fullName ?? 'Master Admin');
    setLastMetrics(null);
    notify('All 10 test bots reset', {
      description: 'Cleared bot submissions and notifications back to Not Started.',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grade 10 Student Bot Tester"
        description="Simulate 10 realistic Grade 10 student test accounts taking the full exam at once to stress-test scoring, strand ranking, and analytics."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Bot Tester' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeItemCount < 100 && (
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                startDecorator={<ClipboardList className="h-4 w-4" />}
                onClick={handleLoad100Items}
              >
                Load 100-Item Exam ({activeItemCount}/100)
              </Button>
            )}
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<RotateCcw className="h-4 w-4" />}
              onClick={() => setResetConfirmOpen(true)}
            >
              Reset All Bots
            </Button>
            <Button
              size="sm"
              loading={isRunning}
              disabled={activeItemCount === 0}
              startDecorator={<Play className="h-4 w-4" />}
              onClick={() => void handleRunAllBots()}
            >
              Run All 10 Bots at Once
            </Button>
          </div>
        }
      />

      {/* System Response KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Exam Size"
          value={`${activeItemCount} items`}
          subtext={
            activeItemCount >= 100
              ? 'Ready for 100-item stress test'
              : 'Click "Load 100-Item Exam" or upload CSV'
          }
          icon={<ClipboardList className="h-4 w-4" />}
          accent={activeItemCount >= 100 ? 'emerald' : 'amber'}
        />
        <StatCard
          label="Test Bots Completed"
          value={`${completedBots} / ${BOT_PERSONAS.length}`}
          subtext="bot1.demobot – bot10.demobot"
          icon={<Users className="h-4 w-4" />}
          accent="red"
        />
        <StatCard
          label="Bot Cohort Mean Score"
          value={completedBots > 0 ? `${meanBotScore}%` : '—'}
          subtext="Realistic Grade 10 spread (not 100%)"
          icon={<Sparkles className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard
          label="Last Batch Response"
          value={lastMetrics ? `${lastMetrics.durationMs} ms` : 'Idle'}
          subtext={
            lastMetrics
              ? `${lastMetrics.totalAnswers.toLocaleString()} responses scored`
              : 'Run bots to measure response'
          }
          icon={<Gauge className="h-4 w-4" />}
          accent="slate"
        />
      </div>

      {/* Realistic Grade 10 Behavior Instructions Panel */}
      <SectionCard
        title="Grade 10 Student Simulation Instructions"
        subtitle="These tester bots are explicitly configured NOT to act like perfect AI—they mimic real 15–16-year-old Grade 10 students."
        action={<StatusBadge label="Human-Like Grade 10 Rules" tone="primary" dot />}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-2 text-xs sm:text-sm text-neutral-700">
            <p className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
              <span>
                <strong>Diverse Student Profiles (10 Archetypes):</strong> Ranges from STEM/ABM/HUMSS
                achievers (~78–88% in their strong domains) down to typical average (~55–65%) and
                rushed/struggling test-takers (~38–50%).
              </span>
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
              <span>
                <strong>Imperfect Grade 10 Reasoning:</strong> Challenging questions lower accuracy
                (-13%), while missed items fall back to plausible multiple-choice guessing instead of
                robotic perfection.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
              <span>
                <strong>End-to-End Pipeline Check:</strong> Each bot submits all active aptitude
                items, career interest Likert ratings, and pathway choices so Counselor assessments,
                bulk report sending, and Psychometric Analytics update immediately.
              </span>
            </p>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-neutral-200 bg-neutral-50 p-4 space-y-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Realism Modifiers
            </p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-neutral-900">
                  Late-Exam Fatigue (Last 30% of Items)
                </p>
                <p className="text-[11px] text-neutral-500">
                  Gradually lowers accuracy near items 70–100 like real students.
                </p>
              </div>
              <Switch
                checked={simulateFatigue}
                onChange={(e) => setSimulateFatigue(e.target.checked)}
              />
            </div>
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-200/70">
              <div>
                <p className="text-xs font-semibold text-neutral-900">
                  Occasional Careless Slips
                </p>
                <p className="text-[11px] text-neutral-500">
                  Adds 4–12% human misreading slips even on familiar domains.
                </p>
              </div>
              <Switch
                checked={simulateCarelessSlips}
                onChange={(e) => setSimulateCarelessSlips(e.target.checked)}
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 10 Bot Accounts Roster & Live Results Table */}
      <SectionCard
        title="Student Tester Bot Accounts (Password: bot123)"
        subtitle="Sign in with any bot account at /login to verify the Student Dashboard and Counselor Notification Report"
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[22%] px-5 py-3.5">Bot Account &amp; Credentials</th>
                <th className="w-[21%] px-4 py-3.5">Grade 10 Persona</th>
                <th className="w-[12%] px-4 py-3.5">Status</th>
                <th className="w-[11%] px-4 py-3.5 text-right">Exam Score</th>
                <th className="w-[15%] px-4 py-3.5">Top Demo Strand</th>
                <th className="w-[19%] px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {botPagination.paginatedItems.map(({ persona, record, rec }) => {
                const status = record?.aptitudeStatus ?? 'not_started';
                const apt = record?.aptitudeResult ?? null;
                return (
                  <tr
                    key={persona.studentId}
                    className="hover:bg-red-50/30 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-neutral-900">{persona.fullName}</p>
                      <p className="mt-0.5 font-mono text-xs text-neutral-500">
                        {persona.username} • pass: {persona.password}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-neutral-800">
                        {persona.archetypeLabel}
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-500 line-clamp-1">
                        {record?.interestResult
                          ? `Top Interest: ${
                              Object.values(record.interestResult.domainScores).sort(
                                (a, b) => b.normalizedScore - a.normalizedScore
                              )[0].label
                            }`
                          : persona.behaviorSummary}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      {getAssessmentStatusBadge(status)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {apt ? (
                        <div>
                          <p className="font-mono text-sm font-semibold text-neutral-900 tabular-nums">
                            {apt.overallPercentage}%
                          </p>
                          <p className="font-mono text-[11px] text-neutral-500 tabular-nums">
                            {apt.rawScore} / {apt.totalQuestions}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {rec?.isCompleteProfile ? (
                        <StatusBadge
                          label={`${rec.rankedStrands[0].shortName} • ${rec.rankedStrands[0].demoAlignmentScore}%`}
                          tone="primary"
                        />
                      ) : (
                        <span className="text-xs text-neutral-400">Pending</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => record && setInspectBot(record)}
                          className="whitespace-nowrap rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                        >
                          View Profile
                        </button>
                        <Button
                          size="sm"
                          disabled={activeItemCount === 0}
                          variant={status === 'completed' ? 'outlined' : 'solid'}
                          color={status === 'completed' ? 'neutral' : 'primary'}
                          onClick={() => handleRunSingleBot(persona.studentId, persona.fullName)}
                        >
                          {status === 'completed' ? 'Re-Run' : 'Run'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={botPagination.page}
          totalPages={botPagination.totalPages}
          totalItems={botPagination.totalItems}
          pageSize={botPagination.pageSize}
          onPageChange={botPagination.setPage}
        />
      </SectionCard>

      {/* Bot Dummy Student Profile & Score Breakdown Modal */}
      <Modal open={Boolean(inspectBot)} onClose={() => setInspectBot(null)}>
        <ModalDialog variant="outlined" sx={{ maxWidth: 560, width: '94%', maxHeight: '88vh', overflow: 'auto' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            {inspectBot?.fullName} — Grade 10 Student Profile
          </DialogTitle>
          <DialogContent>
            {inspectBot && (
              <div className="space-y-4 pt-1 text-xs">
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-neutral-800">
                      {inspectBot.studentId} • Section {inspectBot.section}
                    </span>
                    <span className="text-neutral-500">Guardian: {inspectBot.guardianName}</span>
                  </div>
                  <p className="text-neutral-700 leading-relaxed">{inspectBot.bio}</p>
                  <div className="pt-2 border-t border-neutral-200/70 flex flex-wrap gap-3 text-[11px]">
                    <span>
                      <strong>Pathways:</strong>{' '}
                      {inspectBot.pathwayPreference?.isUndecided
                        ? 'Undecided'
                        : (inspectBot.pathwayPreference?.selectedPathwayIds ?? [])
                            .map((id) => PATHWAY_OPTIONS.find((p) => p.id === id)?.name ?? id)
                            .join(', ') || 'None'}
                    </span>
                    <span>
                      <strong>Sports Activity:</strong>{' '}
                      <span className="capitalize">
                        {inspectBot.pathwayPreference?.sportsActivityLevel ?? 'low'}
                      </span>
                    </span>
                  </div>
                </div>

                {inspectBot.interestResult && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                      Top Career Interests
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {Object.values(inspectBot.interestResult.domainScores)
                        .sort((a, b) => b.normalizedScore - a.normalizedScore)
                        .slice(0, 3)
                        .map((item) => (
                          <div
                            key={item.domain}
                            className="rounded-md border border-neutral-200 bg-white px-3 py-2"
                          >
                            <p className="font-medium text-neutral-800 truncate">{item.label}</p>
                            <p className="font-mono font-semibold text-amber-700">
                              {item.normalizedScore} / 100
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {inspectBot.aptitudeResult ? (
                  <>
                    <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50/60 px-4 py-3">
                      <div>
                        <p className="text-neutral-600">Exam Score</p>
                        <p className="font-mono text-lg font-bold text-red-700">
                          {inspectBot.aptitudeResult.rawScore} / {inspectBot.aptitudeResult.totalQuestions}{' '}
                          ({inspectBot.aptitudeResult.overallPercentage}%)
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-neutral-600">Top Demo Strand</p>
                        <p className="text-sm font-semibold text-neutral-900">
                          {generateMockRecommendation(inspectBot).rankedStrands[0].shortName} (
                          {generateMockRecommendation(inspectBot).rankedStrands[0].demoAlignmentScore}%)
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {APTITUDE_DOMAINS.map((domain) => {
                        const ds = inspectBot.aptitudeResult!.domainScores[domain];
                        return (
                          <div
                            key={domain}
                            className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-2 last:border-b-0"
                          >
                            <span className="font-medium text-neutral-700">
                              {APTITUDE_DOMAIN_META[domain].label}
                            </span>
                            <span className="font-mono text-neutral-900 tabular-nums">
                              {ds.correct}/{ds.total} ({ds.percentage}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="rounded-md border border-dashed border-neutral-200 p-3 text-center text-neutral-500">
                    Aptitude exam not yet taken. Click <strong>Run</strong> to simulate this student taking the exam.
                  </p>
                )}
              </div>
            )}
          </DialogContent>
          <DialogActions>
            <Button size="sm" variant="plain" onClick={() => setInspectBot(null)}>
              Close
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset all 10 Grade 10 test bots?"
        description="This clears simulated exam answers, scores, and counselor report notifications for bot1.demobot through bot10.demobot so you can run a clean test batch."
        confirmLabel="Reset Bots"
        confirmColor="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
};
