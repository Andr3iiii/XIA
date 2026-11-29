import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import type { StrandRecommendationItem } from '@/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CHART_COLORS } from '@/styles/theme';

interface MockShapExplainabilityPanelProps {
  recommendation: StrandRecommendationItem;
  disclaimer?: string;
}

export const MockShapExplainabilityPanel: React.FC<MockShapExplainabilityPanelProps> = ({
  recommendation,
  disclaimer = 'Simulated explanation — actual SHAP analysis will be integrated in Phase 4.',
}) => {
  const chartData = recommendation.factors.map((f) => ({
    name: f.featureName,
    contribution: f.contribution,
    value: f.featureValue,
    direction: f.direction,
  }));

  const maxAbs = Math.max(
    4,
    ...recommendation.factors.map((f) => Math.abs(f.contribution))
  );
  const domainLimit = Math.ceil(maxAbs + 1.5);

  const positiveFactors = recommendation.factors.filter((f) => f.direction === 'positive');
  const negativeOrNeutral = recommendation.factors.filter((f) => f.direction !== 'positive');

  return (
    <div className="space-y-5">
      {/* Disclaimer strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-amber-600" />
          <span className="font-medium">{disclaimer}</span>
        </div>
        <StatusBadge label="Rule-Based Demo Contribution" tone="warning" />
      </div>

      {/* Summary rationale */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-50/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-neutral-900">
            Prototype Contribution Breakdown — {recommendation.strandName} ({recommendation.shortName})
          </h3>
          <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
            Demo Alignment: {recommendation.demoAlignmentScore} / 100
          </span>
        </div>
        <p className="mt-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed">
          {recommendation.summaryExplanation}
        </p>
      </div>

      {/* Diverging Horizontal Bar Chart */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs text-neutral-500">
          <span>Prototype Feature Contribution (Relative to Baseline)</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Positive factor
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Negative / Lowering factor
            </span>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" horizontal={false} />
              <XAxis
                type="number"
                domain={[-domainLimit, domainLimit]}
                tick={{ fill: '#71717a', fontSize: 11 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={175}
                tick={{ fill: '#3f3f46', fontSize: 11 }}
              />
              <ReferenceLine x={0} stroke="#71717a" strokeWidth={1.5} />
              <Tooltip
                formatter={(val: number) => [
                  `${val > 0 ? '+' : ''}${val} pts (demo)`,
                  'Prototype Contribution',
                ]}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e4e4e7',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="contribution" radius={[3, 3, 3, 3]} barSize={18}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      entry.direction === 'positive'
                        ? CHART_COLORS.emerald
                        : entry.direction === 'negative'
                        ? CHART_COLORS.rose
                        : CHART_COLORS.accent
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Positive vs Negative/Less Influential Factor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-neutral-200 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-red-700 mb-3 flex items-center gap-1.5">
            <ArrowUpRight className="h-4 w-4" />
            Positive Contributing Demo Factors ({positiveFactors.length})
          </h4>
          {positiveFactors.length === 0 ? (
            <p className="text-xs text-neutral-500">
              No factors exceeded the prototype baseline for this strand.
            </p>
          ) : (
            <ul className="space-y-3">
              {positiveFactors.map((factor) => (
                <li
                  key={factor.id}
                  className="border-b border-neutral-100 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900">
                      {factor.featureName}
                    </span>
                    <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                      +{factor.contribution}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500">
                    <span>{factor.category}</span>
                    <span>•</span>
                    <span className="font-mono">Value: {factor.featureValue}</span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600">{factor.rationale}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-neutral-200 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-neutral-600 mb-3 flex items-center gap-1.5">
            <ArrowDownRight className="h-4 w-4 text-neutral-500" />
            Negative or Less Influential Factors ({negativeOrNeutral.length})
          </h4>
          {negativeOrNeutral.length === 0 ? (
            <p className="text-xs text-neutral-500">
              All evaluated demo factors contributed positively to this strand.
            </p>
          ) : (
            <ul className="space-y-3">
              {negativeOrNeutral.map((factor) => (
                <li
                  key={factor.id}
                  className="border-b border-neutral-100 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900">
                      {factor.featureName}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums inline-flex items-center gap-0.5 text-neutral-600">
                      {factor.direction === 'neutral' && <Minus className="h-3 w-3" />}
                      {factor.contribution > 0 ? `+${factor.contribution}` : factor.contribution}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500">
                    <span>{factor.category}</span>
                    <span>•</span>
                    <span className="font-mono">Value: {factor.featureValue}</span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600">{factor.rationale}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
