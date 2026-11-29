import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line,
} from 'recharts';
import {
  APTITUDE_DOMAINS,
  APTITUDE_DOMAIN_META,
  INTEREST_DOMAINS,
  INTEREST_DOMAIN_META,
  STRAND_DEFINITIONS,
} from '@/data/strands';
import type {
  AptitudeResult,
  ExplanationFactor,
  InterestResult,
  StrandRecommendationItem,
  SubjectGrade,
} from '@/types';
import { CHART_COLORS } from '@/styles/theme';

const TOOLTIP_STYLE = {
  borderRadius: '8px',
  border: '1px solid #e4e4e7',
  backgroundColor: '#ffffff',
  color: '#18181b',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
};

/** 1. Donut Chart — Strand Alignment Distribution */
export const StrandDonutChart: React.FC<{
  rankedStrands: StrandRecommendationItem[];
  height?: number;
}> = ({ rankedStrands, height = 270 }) => {
  const data = rankedStrands.map((item) => ({
    name: item.shortName,
    value: item.demoAlignmentScore,
    color: STRAND_DEFINITIONS[item.strandCode]?.accentColor ?? CHART_COLORS.primary,
    rank: item.rank,
  }));

  const top = rankedStrands[0];

  return (
    <div className="relative" style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={2.5}
            stroke="#ffffff"
            strokeWidth={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(val: number) => [`${val} / 100`, 'Demo Alignment']}
            contentStyle={TOOLTIP_STYLE}
          />
          <Legend
            verticalAlign="bottom"
            height={32}
            iconType="circle"
            wrapperStyle={{ fontSize: '11px', color: '#52525b' }}
          />
        </PieChart>
      </ResponsiveContainer>
      {top && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Rank #1
          </span>
          <span className="text-base font-bold text-red-700 leading-tight">
            {top.shortName}
          </span>
          <span className="font-mono text-xs font-semibold text-neutral-700 tabular-nums">
            {top.demoAlignmentScore}%
          </span>
        </div>
      )}
    </div>
  );
};

/** 2. Radar Chart — 6 Aptitude Domains */
export const AptitudeRadarChart: React.FC<{ result: AptitudeResult; height?: number }> = ({
  result,
  height = 270,
}) => {
  const data = APTITUDE_DOMAINS.map((domain) => ({
    domain: APTITUDE_DOMAIN_META[domain].shortLabel,
    fullLabel: APTITUDE_DOMAIN_META[domain].label,
    score: result.domainScores[domain]?.percentage ?? 0,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="74%">
          <PolarGrid stroke="#d4d4d8" strokeOpacity={0.8} />
          <PolarAngleAxis dataKey="domain" tick={{ fill: '#52525b', fontSize: 12 }} />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: '#a1a1aa', fontSize: 10 }}
          />
          <Radar
            name="Aptitude (%)"
            dataKey="score"
            stroke={CHART_COLORS.primaryDeep}
            fill={CHART_COLORS.primary}
            fillOpacity={0.22}
            strokeWidth={2.2}
          />
          <Tooltip
            formatter={(val: number) => [`${val}%`, 'Demo Score']}
            contentStyle={TOOLTIP_STYLE}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

/** 3. Smooth Area Chart — 7 Career Interest Domains */
export const InterestAreaChart: React.FC<{ result: InterestResult; height?: number }> = ({
  result,
  height = 265,
}) => {
  const data = INTEREST_DOMAINS.map((domain) => ({
    domain: INTEREST_DOMAIN_META[domain].shortLabel,
    fullLabel: INTEREST_DOMAIN_META[domain].label,
    score: result.domainScores[domain]?.normalizedScore ?? 0,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 14, right: 18, left: -8, bottom: 8 }}>
          <defs>
            <linearGradient id="interestRedGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS.primarySoft} stopOpacity={0.38} />
              <stop offset="95%" stopColor={CHART_COLORS.accent} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis dataKey="domain" tick={{ fill: '#52525b', fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
          <Tooltip
            formatter={(val: number) => [`${val} / 100`, 'Normalized Interest']}
            contentStyle={TOOLTIP_STYLE}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke={CHART_COLORS.primarySoft}
            strokeWidth={2.4}
            fill="url(#interestRedGold)"
            dot={{ r: 4, fill: '#ffffff', stroke: CHART_COLORS.primarySoft, strokeWidth: 2 }}
            activeDot={{ r: 5.5, fill: CHART_COLORS.primary, stroke: '#ffffff', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

/** 4. Multi-Series Line Chart — Quarterly Academic Trend (Q1 → Q4) */
export const AcademicQuarterlyLineChart: React.FC<{
  academics: SubjectGrade[];
  height?: number;
}> = ({ academics, height = 265 }) => {
  const trackedCodes = ['math', 'science', 'english', 'ict', 'tle_business'] as const;
  const lineSpecs: {
    code: (typeof trackedCodes)[number];
    label: string;
    color: string;
  }[] = [
    { code: 'math', label: 'Math', color: CHART_COLORS.primary },
    { code: 'science', label: 'Science', color: CHART_COLORS.accent },
    { code: 'english', label: 'English', color: CHART_COLORS.blue },
    { code: 'ict', label: 'ICT', color: CHART_COLORS.emerald },
    { code: 'tle_business', label: 'TLE / Business', color: CHART_COLORS.violet },
  ];

  const byCode = new Map(academics.map((a) => [a.subjectCode, a]));
  const quarters: { key: 'q1' | 'q2' | 'q3' | 'q4'; label: string }[] = [
    { key: 'q1', label: 'Quarter 1' },
    { key: 'q2', label: 'Quarter 2' },
    { key: 'q3', label: 'Quarter 3' },
    { key: 'q4', label: 'Quarter 4' },
  ];

  const data = quarters.map((q) => {
    const row: Record<string, string | number> = { quarter: q.label };
    for (const spec of lineSpecs) {
      const subj = byCode.get(spec.code);
      if (subj) row[spec.label] = subj[q.key];
    }
    return row;
  });

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 20, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis dataKey="quarter" tick={{ fill: '#52525b', fontSize: 11 }} />
          <YAxis domain={[75, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
          <ReferenceLine y={85} stroke="#d4d4d8" strokeDasharray="4 4" />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: '11px', color: '#52525b' }} />
          {lineSpecs.map((spec) => (
            <Line
              key={spec.code}
              type="monotone"
              dataKey={spec.label}
              stroke={spec.color}
              strokeWidth={2}
              dot={{ r: 3.5, fill: '#ffffff', strokeWidth: 2 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

/** 5. Diverging Bar Chart — Simulated SHAP Feature Contributions */
export const CompactFactorsChart: React.FC<{
  factors: ExplanationFactor[];
  height?: number;
}> = ({ factors, height = 265 }) => {
  const topFactors = factors.slice(0, 6).map((f) => ({
    name: f.featureName.length > 22 ? `${f.featureName.slice(0, 21)}…` : f.featureName,
    fullName: f.featureName,
    contribution: f.contribution,
    direction: f.direction,
  }));

  const maxAbs = Math.max(4, ...topFactors.map((f) => Math.abs(f.contribution)));
  const limit = Math.ceil(maxAbs + 1);

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={topFactors}
          layout="vertical"
          margin={{ top: 8, right: 20, left: 8, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" horizontal={false} />
          <XAxis
            type="number"
            domain={[-limit, limit]}
            tick={{ fill: '#71717a', fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={142}
            tick={{ fill: '#3f3f46', fontSize: 11 }}
          />
          <ReferenceLine x={0} stroke="#71717a" strokeWidth={1.25} />
          <Tooltip
            formatter={(val: number) => [
              `${val > 0 ? '+' : ''}${val} pts`,
              'Demo Contribution',
            ]}
            contentStyle={TOOLTIP_STYLE}
          />
          <Bar dataKey="contribution" radius={[3, 3, 3, 3]} barSize={16}>
            {topFactors.map((entry) => (
              <Cell
                key={entry.fullName}
                fill={
                  entry.direction === 'positive'
                    ? CHART_COLORS.emerald
                    : entry.direction === 'negative'
                    ? CHART_COLORS.rose
                    : CHART_COLORS.sky
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/** Horizontal Bar Chart — Used on Career Interests & Student Detail pages */
export const InterestBarChart: React.FC<{ result: InterestResult; height?: number }> = ({
  result,
  height = 280,
}) => {
  const data = INTEREST_DOMAINS.map((domain) => ({
    domain: INTEREST_DOMAIN_META[domain].shortLabel,
    fullLabel: INTEREST_DOMAIN_META[domain].label,
    score: result.domainScores[domain]?.normalizedScore ?? 0,
    likert: result.domainScores[domain]?.averageLikert ?? 0,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 20, left: 16, bottom: 6 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="domain"
            width={102}
            tick={{ fill: '#3f3f46', fontSize: 12 }}
          />
          <Tooltip
            formatter={(val: number) => [`${val} / 100`, 'Normalized Interest']}
            contentStyle={TOOLTIP_STYLE}
          />
          <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={18} fill={CHART_COLORS.accent} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/** Subject Grades Bar Chart — Used on Academic Records & Student Detail pages */
export const AcademicGradesChart: React.FC<{ academics: SubjectGrade[]; height?: number }> = ({
  academics,
  height = 270,
}) => {
  const data = academics.map((item) => ({
    subject: item.subjectName
      .replace(' 10', '')
      .replace('Araling Panlipunan (Social Studies)', 'Social Studies')
      .replace('TLE — Entrepreneurship & Applied Skills', 'TLE / Business')
      .replace('ICT & Computer Systems', 'ICT'),
    grade: item.finalGrade,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis
            dataKey="subject"
            tick={{ fill: '#52525b', fontSize: 11 }}
            interval={0}
            angle={-15}
            textAnchor="end"
            height={48}
          />
          <YAxis domain={[70, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
          <Tooltip
            formatter={(val: number) => [`${val}`, 'Final Grade']}
            contentStyle={TOOLTIP_STYLE}
          />
          <ReferenceLine y={85} stroke="#a1a1aa" strokeDasharray="4 4" />
          <Bar dataKey="grade" radius={[4, 4, 0, 0]} barSize={32}>
            {data.map((entry) => (
              <Cell
                key={entry.subject}
                fill={entry.grade >= 90 ? CHART_COLORS.primary : CHART_COLORS.accent}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
