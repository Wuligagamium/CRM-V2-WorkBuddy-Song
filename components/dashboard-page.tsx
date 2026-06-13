"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar, Pie } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);

/* ========== 全局 Chart.js 默认值 ========== */

ChartJS.defaults.font.family = "Plus Jakarta Sans, Microsoft YaHei, PingFang SC, Arial, sans-serif";
ChartJS.defaults.font.size = 11;
ChartJS.defaults.color = "#64748b";

/* ========== 假数据 ========== */

const last15Days = Array.from({ length: 15 }, (_, i) => {
  const d = new Date(2026, 5, 13);
  d.setDate(d.getDate() - (14 - i));
  return `${d.getMonth() + 1}/${d.getDate()}`;
});

const dailySales: number[] = [
  38500, 42300, 39800, 51200, 48700, 55900, 62100, 58600, 64500, 70200, 67800, 73400, 78900,
  82300, 85200,
];

const dailyLeads: number[] = [5, 7, 4, 8, 6, 10, 12, 9, 11, 14, 13, 15, 16, 18, 17];

const dailyOrders: number[] = [3, 4, 3, 5, 4, 6, 7, 5, 6, 8, 7, 9, 9, 10, 8];

const leadSources = [
  { label: "官网咨询", value: 42 },
  { label: "电话推广", value: 28 },
  { label: "朋友推荐", value: 22 },
  { label: "线下活动", value: 18 },
];

const funnelStages = [
  { label: "线索获取", value: 110, pct: 100 },
  { label: "需求确认", value: 78, pct: 71 },
  { label: "推产品", value: 52, pct: 47 },
  { label: "成交", value: 24, pct: 22 },
];

const productSales = [
  { label: "AI 智能客服系统", value: 29999 * 6 },
  { label: "CRM 企业版许可证", value: 58800 * 3 },
  { label: "数据可视化仪表盘 Pro", value: 15999 * 5 },
  { label: "自动化营销引擎", value: 42000 * 2 },
  { label: "智能工单分配系统", value: 23800 * 4 },
  { label: "其他", value: 19800 * 3 },
];

const salesPerformance = [
  { name: "林佳", sales: 156800, deals: 8, totalLeads: 28 },
  { name: "王洋", sales: 142500, deals: 6, totalLeads: 24 },
  { name: "赵宁", sales: 98300, deals: 5, totalLeads: 22 },
  { name: "张伟", sales: 86500, deals: 4, totalLeads: 18 },
  { name: "刘芳", sales: 74200, deals: 4, totalLeads: 16 },
  { name: "陈浩", sales: 62100, deals: 3, totalLeads: 14 },
  { name: "周雪", sales: 55800, deals: 3, totalLeads: 15 },
  { name: "吴明", sales: 43600, deals: 2, totalLeads: 10 },
  { name: "黄磊", sales: 32800, deals: 2, totalLeads: 12 },
  { name: "郑敏", sales: 21500, deals: 1, totalLeads: 8 },
];

const thisMonthSales = 85200;
const thisMonthTarget = 100000;
const thisMonthLeads = 110;
const thisMonthOrders = 85;
const completionRate = Math.round((thisMonthSales / thisMonthTarget) * 100);

/* ========== 颜色 ========== */

const COLORS = {
  primary: "#2563eb",
  primaryLight: "#dbeafe",
  success: "#059669",
  successLight: "#d1fae5",
  warning: "#d97706",
  warningLight: "#fef3c7",
  purple: "#7c3aed",
  pink: "#db2777",
  teal: "#0d9488",
  orange: "#ea580c",
  chartLine: "#2563eb",
  chartFill: "rgba(37, 99, 235, 0.06)",
  chartGrid: "#f1f5f9",
};

const sourceColors = [COLORS.primary, COLORS.success, COLORS.warning, COLORS.orange];
const sourceBgColors = [COLORS.primaryLight, COLORS.successLight, COLORS.warningLight, "#fff7ed"];
const pieColors = [COLORS.primary, COLORS.success, COLORS.warning, COLORS.purple, COLORS.pink, COLORS.teal];


/* ========== 工具函数 ========== */

function formatPrice(v: number) {
  return `¥${v.toLocaleString("zh-CN")}`;
}

/* ========== Shared UI Components ========== */

/* ========== 卡片组件 ========== */

function StatCard({
  icon,
  label,
  value,
  trend,
  trendLabel,
  color = COLORS.primary,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  trend?: string;
  trendLabel?: string;
  color?: string;
}) {
  return (
    <div className="flex cursor-pointer items-center gap-3.5 rounded-[8px] border border-slate-200 bg-white px-4 py-[18px] transition-colors duration-200 hover:border-slate-300">
      <div
        className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[10px]"
        style={{ backgroundColor: `${color}12`, color }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-extrabold text-slate-500">{label}</div>
        <div className="mt-1 text-xl font-extrabold text-[#1e293b]">{value}</div>
        {trend ? (
          <div className="mt-0.5 text-[11px] font-bold">
            <span
              className={
                trend.startsWith("+") ? "text-[#059669]" : trend === "0" ? "text-slate-400" : ""
              }
            >
              {trend}
            </span>
            {trendLabel ? (
              <span className="ml-1 text-slate-400">{trendLabel}</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Card({
  children,
  className = "",
  title,
}: {
  children: ReactNode;
  className?: string;
  title: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-[8px] border border-slate-200 bg-white ${className}`}
    >
      <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
        <h3 className="m-0 text-sm font-extrabold text-[#1e293b]">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

/* ========== 仪表盘主体 ========== */

type TrendTab = "sales" | "leads" | "orders";

const trendTabs: { key: TrendTab; label: string }[] = [
  { key: "sales", label: "销售额" },
  { key: "leads", label: "客户线索数" },
  { key: "orders", label: "订单数" },
];

export default function DashboardPage() {
  const [activeTrendTab, setActiveTrendTab] = useState<TrendTab>("sales");
  const [salesSortBy, setSalesSortBy] = useState<"sales" | "rate">("sales");

  /* ——— 趋势图数据 ——— */
  function trendDataset(key: TrendTab) {
    const data = key === "sales" ? dailySales : key === "leads" ? dailyLeads : dailyOrders;
    const label = trendTabs.find((t) => t.key === key)!.label;
    return {
      labels: last15Days,
      datasets: [
        {
          label,
          data,
          borderColor: COLORS.chartLine,
          backgroundColor: COLORS.chartFill,
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: COLORS.chartLine,
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          borderWidth: 2.5,
        },
      ],
    };
  }

  const trendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { color: COLORS.chartGrid, drawBorder: false },
        ticks: { font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: COLORS.chartGrid, drawBorder: false },
        ticks: {
          font: { size: 11 },
          callback(value: string | number) {
            if (activeTrendTab === "sales") return `${Number(value).toLocaleString()}`;
            return value;
          },
        },
      },
    },
  };

  /* ——— 线索来源条形图 ——— */
  const sourceBarData = {
    labels: leadSources.map((s) => s.label),
    datasets: [
      {
        label: "线索数",
        data: leadSources.map((s) => s.value),
        backgroundColor: sourceColors,
        borderRadius: 4,
        borderSkipped: false,
        barThickness: 22,
      },
    ],
  };

  const sourceBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: "y" as const,
    plugins: { legend: { display: false } },
    layout: { padding: { top: 4, bottom: 4 } },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: COLORS.chartGrid, drawBorder: false },
        ticks: { stepSize: 10, font: { size: 11 } },
        max: Math.max(...leadSources.map((s) => s.value)) + 10,
      },
      y: { grid: { display: false }, ticks: { font: { size: 12, weight: "bold" as const } } },
    },
  };

  /* ——— 漏斗图（梯形 + 阶段间渐变区分）——— */
function FunnelChart({
  stages,
}: {
  stages: { label: string; value: number; pct: number }[];
}) {
  const svgW = 380;
  const svgH = 240;
  const cx = svgW / 2;
  const topW = 276;
  const botW = 64;
  const stageH = svgH / stages.length;
  const gap = 2;

  // 每阶段不同的渐变配色：由深到浅，区分各阶段
  const stageGradients: { top: string; bot: string }[] = [
    { top: "#1e3a5f", bot: "#2563eb" },  // 最深 → 深蓝
    { top: "#2563eb", bot: "#3b82f6" },  // 深蓝 → 中蓝
    { top: "#3b82f6", bot: "#60a5fa" },  // 中蓝 → 浅蓝
    { top: "#60a5fa", bot: "#93c5fd" },  // 浅蓝 → 最浅
  ];

  const gradDefs = stages.map((s, i) => {
    const g = stageGradients[i] ?? stageGradients[stageGradients.length - 1];
    return (
      <linearGradient key={s.label} id={`funnelGrad-${i}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={g.top} />
        <stop offset="100%" stopColor={g.bot} />
      </linearGradient>
    );
  });

  const polys = stages.map((s, i) => {
    const y0 = i * stageH;
    const y1 = y0 + stageH - gap;
    const t = i / stages.length;
    const t1 = (i + 1) / stages.length;
    const w0 = topW - (topW - botW) * t;
    const w1 = topW - (topW - botW) * t1;
    return {
      pts: [
        `${cx - w0 / 2},${y0}`,
        `${cx + w0 / 2},${y0}`,
        `${cx + w1 / 2},${y1}`,
        `${cx - w1 / 2},${y1}`,
      ].join(" "),
      y0, y1, w0, w1, stage: s, index: i,
    };
  });

  const midColors = stageGradients.map((g) => g.bot);

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="h-full w-full"
      aria-label="客户转化漏斗"
      role="img"
    >
      <defs>{gradDefs}</defs>

      {/* 中心虚线 */}
      <line x1={cx} y1="0" x2={cx} y2={svgH} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3,3" opacity="0.35" />

      {polys.map((p) => (
        <g key={p.stage.label}>
          {/* 梯形主体 */}
          <polygon
            className="transition-opacity duration-200 hover:opacity-85"
            points={p.pts}
            fill={`url(#funnelGrad-${p.index})`}
            stroke={midColors[p.index]}
            strokeWidth="1"
          />
          {/* 左侧标签 */}
          <text
            x={cx - topW / 2 - 8}
            y={p.y0 + stageH / 2 + 1}
            fill="#1e293b"
            fontSize="12"
            fontWeight="700"
            textAnchor="end"
            dominantBaseline="middle"
          >
            {p.stage.label}
          </text>
          {/* 右侧数值 */}
          <text
            x={cx + topW / 2 + 8}
            y={p.y0 + stageH / 2 + 1}
            fill="#1e293b"
            fontSize="12"
            fontWeight="800"
            textAnchor="start"
            dominantBaseline="middle"
          >
            {p.stage.value}
          </text>
          {/* 梯形内百分比 */}
          <text
            x={cx}
            y={p.y0 + stageH / 2 + 1}
            fill="#fff"
            fontSize="11"
            fontWeight="700"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {p.stage.pct}%
          </text>
        </g>
      ))}
    </svg>
  );
}

  /* ——— 商品销售饼图 ——— */
  const pieData = {
    labels: productSales.map((p) => p.label),
    datasets: [
      {
        data: productSales.map((p) => p.value),
        backgroundColor: pieColors,
        borderWidth: 2,
        borderColor: "#fff",
      },
    ],
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 4, bottom: 4 } },
    plugins: {
      legend: {
        position: "right" as const,
        labels: {
          boxWidth: 10,
          padding: 12,
          font: { size: 11, weight: "bold" as const },
          color: "#1e293b",
        },
      },
    },
  };

  /* ——— 销售人员排行榜 ——— */
  const sortedBySales = [...salesPerformance].sort((a, b) => b.sales - a.sales);
  const sortedByRate = [...salesPerformance]
    .map((p) => ({ ...p, rate: p.totalLeads > 0 ? Math.round((p.deals / p.totalLeads) * 100) : 0 }))
    .sort((a, b) => b.rate - a.rate);

  const salesBarData = {
    labels: sortedBySales.map((p) => p.name),
    datasets: [
      {
        label: "销售额（万元）",
        data: sortedBySales.map((p) => Math.round(p.sales / 10000)),
        backgroundColor: sortedBySales.map((_, i) =>
          i < 3 ? COLORS.primary : "#dbeafe",
        ),
        borderRadius: 4,
        borderSkipped: false,
        barThickness: 22,
      },
    ],
  };

  const rateBarData = {
    labels: sortedByRate.map((p) => p.name),
    datasets: [
      {
        label: "转化率（%）",
        data: sortedByRate.map((p) => p.rate),
        backgroundColor: sortedByRate.map((_, i) =>
          i < 3 ? COLORS.success : "#d1fae5",
        ),
        borderRadius: 4,
        borderSkipped: false,
        barThickness: 22,
      },
    ],
  };

  const personBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: "y" as const,
    plugins: { legend: { display: false } },
    scales: {
      x: { beginAtZero: true, grid: { color: COLORS.chartGrid, drawBorder: false } },
      y: { grid: { display: false }, ticks: { font: { size: 11 } } },
    },
  };

  /* ——— 业绩进度数据 ——— */
  const monthlyTarget = 100000;
  const monthlyActual = 85200;

  return (
    <>
        <header className="mb-5">
          <h1 className="m-0 text-[30px] font-bold leading-[1.16] text-[#1e293b] max-[760px]:text-2xl">
            数据仪表盘
          </h1>
          <p className="mt-2 max-w-[720px] text-[13px] leading-[1.65] text-slate-500">
            实时掌握销售业绩、客户线索和订单动态，助力决策提效。
          </p>
        </header>

        {/* ===== 顶部核心数据卡片 ===== */}
        <div className="mb-5 grid grid-cols-4 gap-3.5 max-[1080px]:grid-cols-2 max-[560px]:grid-cols-1">
          <StatCard
            label="本月销售额"
            value={formatPrice(thisMonthSales)}
            trend="+12.3%"
            trendLabel="较上月"
            color={COLORS.primary}
            icon={
              <svg className="h-[22px] w-[22px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            }
          />
          <StatCard
            label="本月客户线索数"
            value={`${thisMonthLeads}`}
            trend="+8 条"
            trendLabel="较上月"
            color={COLORS.success}
            icon={
              <svg className="h-[22px] w-[22px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            }
          />
          <StatCard
            label="本月订单数"
            value={`${thisMonthOrders}`}
            trend="+15 单"
            trendLabel="较上月"
            color={COLORS.warning}
            icon={
              <svg className="h-[22px] w-[22px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path d="M9 11h6" />
                <path d="M9 15h6" />
                <path d="M8 3h8l2 3v15H6V6z" />
              </svg>
            }
          />
          <StatCard
            label="业绩完成情况"
            value={`${completionRate}%`}
            trend={`已完成 ${formatPrice(monthlyActual)}`}
            trendLabel={`目标 ${formatPrice(monthlyTarget)}`}
            color={COLORS.primary}
            icon={
              <svg className="h-[22px] w-[22px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            }
          />
        </div>

        {/* 业绩完成进度条（不超过 100%） */}
        <div className="mb-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-500">本月业绩目标进度</span>
            <span className="font-extrabold tabular-nums text-[#2563eb]">{completionRate}%</span>
          </div>
          <div className="h-[8px] overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${completionRate}%`,
                background: `linear-gradient(90deg, #2563eb, #60a5fa)`,
              }}
            />
          </div>
        </div>

        {/* ===== 业绩趋势图（独立一行） ===== */}
        <div className="mb-5">
          <Card title="业绩趋势">
            <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1">
              {trendTabs.map((tab) => (
                <button
                  className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors duration-200 ${
                    activeTrendTab === tab.key
                      ? "bg-white text-[#2563eb]"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTrendTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="h-[260px]">
              <Line data={trendDataset(activeTrendTab)} options={trendOptions} />
            </div>
          </Card>
        </div>

        {/* ===== 线索来源 + 漏斗 + 饼图（一行三列） ===== */}
        <div className="mb-5 grid grid-cols-3 gap-4 max-[1080px]:grid-cols-1">
          <Card title="线索来源排行榜" className="max-[1080px]:col-span-1">
            <div className="h-[240px]">
              <Bar data={sourceBarData} options={sourceBarOptions} />
            </div>
          </Card>
          <Card title="客户转化漏斗" className="max-[1080px]:col-span-1">
            <div className="h-[240px]">
              <FunnelChart stages={funnelStages} />
            </div>
          </Card>
          <Card title="售卖商品统计" className="max-[1080px]:col-span-1">
            <div className="h-[240px]">
              <Pie data={pieData} options={pieOptions} />
            </div>
          </Card>
        </div>

        {/* ===== 销售人员业绩排行榜 ===== */}
        <Card title="销售人员业绩排行榜">
          <div className="mb-3 flex gap-1 rounded-lg bg-slate-100 p-1">
            <button
              className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors duration-200 ${
                salesSortBy === "sales"
                  ? "bg-white text-[#2563eb]"
                  : "text-slate-400 hover:text-slate-700"
              }`}
              type="button"
              onClick={() => setSalesSortBy("sales")}
            >
              销售业绩 TOP10
            </button>
            <button
              className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors duration-200 ${
                salesSortBy === "rate"
                  ? "bg-white text-[#2563eb]"
                  : "text-slate-400 hover:text-slate-700"
              }`}
              type="button"
              onClick={() => setSalesSortBy("rate")}
            >
              销售转化率 TOP10
            </button>
          </div>
          <div className="h-[300px]">
            {salesSortBy === "sales" ? (
              <Bar data={salesBarData} options={personBarOptions} />
            ) : (
              <Bar data={rateBarData} options={personBarOptions} />
            )}
          </div>
        </Card>
    </>
  );
}
