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
  LabelList,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { StrandRecommendationItem } from '@/types';
import { CHART_COLORS } from '@/styles/theme';

interface MockShapExplainabilityPanelProps {
  recommendation: StrandRecommendationItem;
  disclaimer?: string;
}

export const MockShapExplainabilityPanel: React.FC<MockShapExplainabilityPanelProps> = ({
  recommendation,
  disclaimer = 'Demo prototype weights — SHAP explainability integrates with the ML model in Phase 4.',
}) => {
  const chartData = recommendation.factors.slice(0, 7).map((f) => ({
    name: f.featureName.length > 24 ? `${f.featureName.slice(0, 23)}…` : f.featureName,
    fullName: f.featureName,
    contribution: f.contribution,
    value: f.featureValue,
    direction: f.direction,
  }));

  const maxAbs = Math.max(
    4,
    ...chartData.map((f) => Math.abs(f.contribution))
  );
  const domainLimit = Math.ceil(maxAbs + 2.5);

  const positiveFactors = recommendation.factors
    .filter((f) => f.direction === 'positive')
    .slice(0, 4);
  const loweringFactors = recommendation.factors
    .filter((f) => f.direction === 'negative')
    .slice(0, 3);

  return (
    <div className="space-y-4">
      {/* Main 2-Column Visual Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Diverging Factor Impact Chart */}
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <p className="text-xs font-semibold text-neutral-800">
              Factor Impact on {recommendation.shortName} Fit
            </p>
            <div className="flex items-center gap-3 text-[11px] text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                Supports Fit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
                Lowers Fit
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 6, right: 42, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[-domainLimit, domainLimit]}
                  tick={{ fill: '#71717a', fontSize: 11 }}
                  tickFormatter={(v: number) => (v > 0 ? `+${v}` : `${v}`)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={156}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#27272a', fontSize: 11.5, fontWeight: 500 }}
                />
                <ReferenceLine x={0} stroke="#a1a1aa" strokeWidth={1.25} />
                <Tooltip
                  formatter={(val: number) => [
                    `${val > 0 ? '+' : ''}${val} pts`,
                    'Impact',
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
                      key={entry.fullName}
                      fill={
                        entry.direction === 'positive'
                          ? CHART_COLORS.emerald
                          : entry.direction === 'negative'
                          ? CHART_COLORS.rose
                          : '#a1a1aa'
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="contribution"
                    position="right"
                    formatter={(val: number) => (val > 0 ? `+${val}` : `${val}`)}
                    style={{ fill: '#27272a', fontSize: 11, fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Concise Strand Match Card + Compact Key Drivers */}
        <div className="lg:col-span-5 rounded-xl border border-neutral-200 bg-neutral-50/60 p-4 flex flex-col justify-between gap-4">
          {/* Selected Strand Header */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-white px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Rank #{recommendation.rank} Strand
              </p>
              <p className="text-sm font-bold text-neutral-900 truncate">
                {recommendation.shortName}
              </p>
              <p className="text-[11px] text-neutral-500 truncate">
                {recommendation.strandName}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-xl font-bold text-red-700 tabular-nums">
                {recommendation.demoAlignmentScore}%
              </p>
              <p className="text-[10px] font-medium text-neutral-500">Match Score</p>
            </div>
          </div>

          {/* Compact Key Drivers Lists */}
          <div className="space-y-3 flex-1">
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Top Strengths
              </p>
              {positiveFactors.length === 0 ? (
                <p className="text-xs text-neutral-500">No strong positive drivers.</p>
              ) : (
                <div className="space-y-1.5">
                  {positiveFactors.map((factor) => (
                    <div
                      key={factor.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-neutral-200/80 bg-white px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-neutral-800 truncate">
                        {factor.featureName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-neutral-500">
                          {factor.featureValue}
                        </span>
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 tabular-nums">
                          +{factor.contribution}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {loweringFactors.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                  <ArrowDownRight className="h-3.5 w-3.5" />
                  Watch-Outs
                </p>
                <div className="space-y-1.5">
                  {loweringFactors.map((factor) => (
                    <div
                      key={factor.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-neutral-200/80 bg-white px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-neutral-800 truncate">
                        {factor.featureName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-neutral-500">
                          {factor.featureValue}
                        </span>
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700 tabular-nums">
                          {factor.contribution}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle 1-Line Footnote */}
      <p className="text-[11px] text-neutral-400">{disclaimer}</p>
    </div>
  );
};
