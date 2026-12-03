'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Clock,
  Download,
  Eye,
  EyeOff,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { getDashboard, moderateComment } from '../../lib/admin/api.js';
import { btnPrimary, btnSecondary, focusRing } from './ui';

export function formatBytes(bytes) {
  const b = Number(bytes);
  if (!Number.isFinite(b) || b <= 0) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatRelativeTime(isoString, now = new Date()) {
  if (!isoString) return '';
  const target = new Date(isoString);
  const nowDate = now instanceof Date ? now : new Date(now);
  const diffSec = Math.floor((nowDate.getTime() - target.getTime()) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'Hôm qua';
  if (diffDay < 30) return `${diffDay} ngày trước`;
  const day = String(target.getDate()).padStart(2, '0');
  const month = String(target.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export function buildChartPaths(points = [], width = 600, height = 260, padding = { top: 20, right: 20, bottom: 35, left: 45 }) {
  if (!Array.isArray(points) || points.length === 0) {
    return {
      linePath1: '',
      areaPath1: '',
      linePath2: '',
      areaPath2: '',
      points1: [],
      points2: [],
      xLabels: [],
      yTicks: [
        { val: 0, y: padding.top + height - padding.top - padding.bottom },
        { val: 10, y: padding.top + (height - padding.top - padding.bottom) * 0.75 },
        { val: 20, y: padding.top + (height - padding.top - padding.bottom) * 0.5 },
        { val: 30, y: padding.top + (height - padding.top - padding.bottom) * 0.25 },
        { val: 40, y: padding.top },
      ],
      maxVal: 40,
    };
  }

  const chartW = Math.max(10, width - padding.left - padding.right);
  const chartH = Math.max(10, height - padding.top - padding.bottom);

  let maxVal = 0;
  for (const pt of points) {
    const v1 = Number(pt.pageViews) || 0;
    const v2 = Number(pt.sessions) || 0;
    if (v1 > maxVal) maxVal = v1;
    if (v2 > maxVal) maxVal = v2;
  }
  if (maxVal === 0) maxVal = 10;
  const step = Math.ceil(maxVal / 4);
  const roundedMax = Math.max(4, step * 4);

  const n = points.length;
  const xStep = n > 1 ? chartW / (n - 1) : chartW / 2;

  const points1 = [];
  const points2 = [];
  const xLabels = [];

  points.forEach((pt, i) => {
    const x = padding.left + (n === 1 ? chartW / 2 : i * xStep);
    const v1 = Number(pt.pageViews) || 0;
    const v2 = Number(pt.sessions) || 0;
    const y1 = padding.top + chartH - (v1 / roundedMax) * chartH;
    const y2 = padding.top + chartH - (v2 / roundedMax) * chartH;

    points1.push({ x, y: y1, val: v1, date: pt.date, label: pt.label });
    points2.push({ x, y: y2, val: v2, date: pt.date, label: pt.label });

    const stride = n > 35 ? 7 : (n > 14 ? 3 : 1);
    if (i % stride === 0 || i === n - 1) {
      xLabels.push({ x, label: pt.label, date: pt.date });
    }
  });

  const makeLinePath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} h 2`;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const cx = ((prev.x + cur.x) / 2).toFixed(1);
      d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    }
    return d;
  };

  const linePath1 = makeLinePath(points1);
  const linePath2 = makeLinePath(points2);

  const groundY = (padding.top + chartH).toFixed(1);
  const areaPath1 = points1.length > 0
    ? `${linePath1} L ${points1[points1.length - 1].x.toFixed(1)} ${groundY} L ${points1[0].x.toFixed(1)} ${groundY} Z`
    : '';
  const areaPath2 = points2.length > 0
    ? `${linePath2} L ${points2[points2.length - 1].x.toFixed(1)} ${groundY} L ${points2[0].x.toFixed(1)} ${groundY} Z`
    : '';

  const yTicks = [0, 1, 2, 3, 4].map((i) => {
    const val = Math.round((roundedMax / 4) * i);
    const y = padding.top + chartH - (i / 4) * chartH;
    return { val, y };
  });

  return {
    linePath1,
    areaPath1,
    linePath2,
    areaPath2,
    points1,
    points2,
    xLabels,
    yTicks,
    maxVal: roundedMax,
  };
}

export function exportDashboardCsv(seriesData = [], kpis = {}) {
  const rows = [
    ['BÁO CÁO THỐNG KÊ TRUY CẬP VÀ TƯƠNG TÁC UMT VIRTUAL TOUR'],
    ['Ngày xuất', new Date().toLocaleString('vi-VN')],
    [''],
    ['CHỈ SỐ TỔNG QUAN (KPIS)'],
    ['Tổng khách tham quan', kpis.totalVisitors ?? 0],
    ['Thời gian tham quan TB (phút)', kpis.avgSessionMin ?? 0],
    ['Tổng lượt xem trang', kpis.totalPageViews ?? 0],
    ['Tổng lượt thích', kpis.totalLikes ?? 0],
    ['Tổng bình luận', kpis.totalComments ?? 0],
    ['Số khung tranh trưng bày', `${kpis.assignedFrames ?? 0} / ${kpis.totalImages ?? 0}`],
    [''],
    ['HOẠT ĐỘNG THEO NGÀY'],
    ['Ngày', 'Nhãn', 'Lượt xem trang (PageViews)', 'Phiên tham quan (Sessions)', 'Lượt mở tranh (ExhibitViews)'],
  ];

  for (const row of seriesData) {
    rows.push([row.date, row.label, row.pageViews, row.sessions, row.exhibitViews ?? 0]);
  }

  const csvContent = '\uFEFF' + rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  return csvContent;
}

function MiniBarSparkline({ values = [], colorClass = 'fill-success' }) {
  const max = Math.max(1, ...values);
  const barW = 4;
  const gap = 3;
  const h = 24;
  return (
    <svg className="h-6 w-12 shrink-0" viewBox="0 0 46 24" aria-hidden="true">
      {values.map((v, idx) => {
        const barH = Math.max(3, Math.round((v / max) * h));
        const y = h - barH;
        const x = idx * (barW + gap);
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={barW}
            height={barH}
            rx="1"
            className={`${colorClass} opacity-85`}
          />
        );
      })}
    </svg>
  );
}

export default function DashboardPanel({ initialData = null, onNavigate }) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState('30d'); // 7d | 30d | 90d
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [modifyingId, setModifyingId] = useState(null);

  const chartGradientId = useId();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu bảng điều khiển');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialData) {
      loadData();
    }
  }, [initialData, loadData]);

  const kpis = data?.kpis ?? {
    totalVisitors: 0,
    visitorsDeltaPct: 0,
    newVisitors7d: 0,
    visitorsSparkline: [0, 0, 0, 0, 0, 0, 0],
    avgSessionMin: 0,
    avgSessionDeltaPct: 0,
    totalPageViews: 0,
    pageViewsDeltaPct: 0,
    uniqueVisitorsTotal: 0,
    totalLikes: 0,
    likesToday: 0,
    likesSparkline: [0, 0, 0, 0, 0, 0, 0],
    totalComments: 0,
    commentsToday: 0,
    pendingOrHiddenComments: 0,
    assignedFrames: 0,
    totalImages: 0,
    fillRatePct: 0,
  };

  const seriesPoints = useMemo(() => {
    return data?.series?.[timeRange] ?? [];
  }, [data, timeRange]);

  const chartData = useMemo(() => {
    return buildChartPaths(seriesPoints, 720, 260, { top: 20, right: 20, bottom: 35, left: 45 });
  }, [seriesPoints]);

  const handleDownloadCsv = () => {
    const activeSeries = data?.series?.[timeRange] || data?.series?.['30d'] || [];
    const csvStr = exportDashboardCsv(activeSeries, kpis);
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `UMT_Dashboard_Report_${timeRange}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleModerate = async (act, targetAction) => {
    setModifyingId(act.id);
    try {
      await moderateComment({
        action: targetAction,
        imageId: act.imageId,
        commentId: act.id,
      });

      // Cập nhật state local ngay lập tức
      setData((prev) => {
        if (!prev) return prev;
        let nextRecent = Array.isArray(prev.recentActivity) ? [...prev.recentActivity] : [];
        if (targetAction === 'delete') {
          nextRecent = nextRecent.filter((r) => r.id !== act.id);
        } else if (targetAction === 'hide') {
          nextRecent = nextRecent.map((r) => (r.id === act.id ? { ...r, hidden: true } : r));
        } else if (targetAction === 'show') {
          nextRecent = nextRecent.map((r) => (r.id === act.id ? { ...r, hidden: false } : r));
        }
        return {
          ...prev,
          recentActivity: nextRecent,
        };
      });
    } catch (err) {
      alert(err.message || 'Lỗi khi kiểm duyệt bình luận');
    } finally {
      setModifyingId(null);
    }
  };

  const storage = data?.storage ?? {
    totalBytes: 0,
    uploadsBytes: 0,
    dataBytes: 0,
    backupsBytes: 0,
  };

  const totalStorage = storage.totalBytes || 1;
  const uploadsPct = Math.round((storage.uploadsBytes / totalStorage) * 100);
  const dataPct = Math.round((storage.dataBytes / totalStorage) * 100);
  const backupsPct = Math.max(0, 100 - uploadsPct - dataPct);

  return (
    <div className="space-y-6">
      {/* 1. Header Overview Gentelella v4.2 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-success">
              Tổng quan hệ thống
            </span>
            <span className="text-fg-subtle">·</span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">
              Gentelella v4.2
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-fg md:text-3xl">
            Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className={`${btnSecondary} gap-2 text-xs font-bold`}
            title="Tải lại số liệu mới nhất"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className={`${btnPrimary} gap-2 text-xs font-bold shadow-sm`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xuất báo cáo CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-control border border-warning/40 bg-warning-soft/20 p-4 text-xs font-semibold text-warning-foreground">
          {error}
        </div>
      )}

      {/* 2. Lưới 6 Thẻ KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* Thẻ 1: Khách tham quan */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-fast hover:border-line-strong">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-control bg-success/15 text-success">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">Khách tham quan</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black text-fg">{kpis.totalVisitors.toLocaleString('vi-VN')}</span>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success border border-success/30">
                    +{kpis.visitorsDeltaPct}%
                  </span>
                </div>
              </div>
            </div>
            <MiniBarSparkline values={kpis.visitorsSparkline} colorClass="fill-success" />
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-fg-muted border-t border-line/60 pt-3">
            <span>+{kpis.newVisitors7d} khách trong 7 ngày</span>
            <span className="text-success font-medium">Đang tăng trưởng</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-success/30" />
        </div>

        {/* Thẻ 2: Thời gian tham quan TB */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-fast hover:border-line-strong">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-control bg-accent/15 text-accent">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">Thời gian tham quan TB</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black text-fg">{kpis.avgSessionMin} phút</span>
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent border border-accent/30">
                    {kpis.avgSessionDeltaPct >= 0 ? `+${kpis.avgSessionDeltaPct}%` : `${kpis.avgSessionDeltaPct}%`}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-fg-muted border-t border-line/60 pt-3">
            <span>Trung bình mỗi phiên xem 3D</span>
            <span className="text-accent font-medium">Ổn định</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-accent" />
        </div>

        {/* Thẻ 3: Lượt xem trang & tranh */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-fast hover:border-line-strong">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-control bg-chart-violet/15 text-chart-violet">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">Lượt xem trang & tranh</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black text-fg">{kpis.totalPageViews.toLocaleString('vi-VN')}</span>
                  <span className="rounded-full bg-chart-violet/10 px-2 py-0.5 text-[10px] font-bold text-chart-violet border border-chart-violet/30">
                    +{kpis.pageViewsDeltaPct}%
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-fg-muted border-t border-line/60 pt-3">
            <span>{kpis.uniqueVisitorsTotal} khách duy nhất</span>
            <span className="text-chart-violet font-medium">Tích cực</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-chart-violet" />
        </div>

        {/* Thẻ 4: Lượt thả tim */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-fast hover:border-line-strong">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-control bg-success/15 text-success">
                <Heart className="h-5 w-5 fill-success/20" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">Lượt thả tim (Likes)</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black text-fg">{kpis.totalLikes.toLocaleString('vi-VN')}</span>
                </div>
              </div>
            </div>
            <MiniBarSparkline values={kpis.likesSparkline} colorClass="fill-success" />
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-fg-muted border-t border-line/60 pt-3">
            <span>+{kpis.likesToday} lượt thích hôm nay</span>
            <span className="text-success font-medium">Tương tác cao</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-success" />
        </div>

        {/* Thẻ 5: Bình luận khách xem */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-fast hover:border-line-strong">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-control bg-warning/15 text-warning">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">Bình luận khách xem</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black text-fg">{kpis.totalComments.toLocaleString('vi-VN')}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-fg-muted border-t border-line/60 pt-3">
            <span>+{kpis.commentsToday} hôm nay · {kpis.pendingOrHiddenComments} đang ẩn</span>
            <span className="text-warning font-medium">Cần kiểm duyệt</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-warning" />
        </div>

        {/* Thẻ 6: Khung tranh trưng bày */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-fast hover:border-line-strong">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-control bg-accent/15 text-accent">
                <ImageIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">Khung tranh trưng bày</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black text-fg">{kpis.assignedFrames} / {kpis.totalImages}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-fg-muted border-t border-line/60 pt-3">
            <span>Tỉ lệ trưng bày: {kpis.fillRatePct}%</span>
            <span className="text-accent font-medium">{kpis.fillRatePct}% đã gán</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-surface-muted overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-normal"
              style={{ width: `${Math.min(100, Math.max(0, kpis.fillRatePct))}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. Hàng giữa: Biểu đồ Spline + Hoạt động gần đây */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Biểu đồ SVG Area + Dual Spline */}
        <div className="rounded-panel border border-line bg-surface p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-fg">Hoạt động truy cập không gian ảo</h2>
              <div className="mt-1 flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-success font-semibold">
                  <span className="inline-block h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                  Lượt xem trang
                </span>
                <span className="flex items-center gap-1.5 text-accent font-semibold">
                  <span className="inline-block h-0.5 w-3 bg-accent" aria-hidden="true" />
                  Phiên tham quan
                </span>
              </div>
            </div>

            <div role="group" aria-label="Khoảng thời gian" className="flex rounded-control border border-line p-0.5 bg-surface-muted">
              {['7d', '30d', '90d'].map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setTimeRange(range)}
                  aria-pressed={timeRange === range}
                  className={`px-3 py-1 text-xs font-bold rounded-[calc(var(--radius-control)-2px)] transition-colors duration-fast ${focusRing} ${
                    timeRange === range
                      ? 'bg-surface text-success shadow-sm'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {range === '7d' ? '7 ngày' : range === '30d' ? '30 ngày' : '90 ngày'}
                </button>
              ))}
            </div>
          </div>

          {/* Khung vẽ SVG */}
          <div className="relative mt-4 w-full overflow-hidden">
            <svg
              className="w-full h-64 overflow-visible"
              viewBox="0 0 720 260"
              preserveAspectRatio="none"
              role="img"
              aria-label="Biểu đồ hoạt động truy cập"
            >
              <defs>
                <linearGradient id={chartGradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" className="text-success" stopColor="currentColor" stopOpacity="0.25" />
                  <stop offset="100%" className="text-success" stopColor="currentColor" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Lưới ngang (Y Ticks) */}
              {chartData.yTicks.map((tick, i) => (
                <g key={i}>
                  <line
                    x1="45"
                    y1={tick.y}
                    x2="700"
                    y2={tick.y}
                    className="stroke-line"
                    strokeDasharray="2 4"
                    strokeWidth="1"
                  />
                  <text
                    x="38"
                    y={tick.y + 3}
                    textAnchor="end"
                    className="fill-fg-subtle text-[10px] select-none font-mono"
                  >
                    {tick.val}
                  </text>
                </g>
              ))}

              {/* Tô vùng Area đường 1 */}
              {chartData.areaPath1 && (
                <path d={chartData.areaPath1} fill={`url(#${chartGradientId})`} />
              )}

              {/* Đường 1 (Lượt xem trang): nét liền màu Xanh ngọc */}
              {chartData.linePath1 && (
                <path
                  d={chartData.linePath1}
                  fill="none"
                  className="stroke-success"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Đường 2 (Phiên tham quan): nét đứt màu Accent */}
              {chartData.linePath2 && (
                <path
                  d={chartData.linePath2}
                  fill="none"
                  className="stroke-accent"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Điểm tương tác trên đường 1 */}
              {chartData.points1.map((pt, i) => (
                <circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredPoint?.index === i ? 5 : 2.5}
                  className="fill-surface stroke-success transition-all duration-fast cursor-pointer"
                  strokeWidth="2"
                  onMouseEnter={() => setHoveredPoint({ index: i, ...pt, sessionVal: chartData.points2[i]?.val })}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              ))}

              {/* Nhãn trục X ở đáy */}
              {chartData.xLabels.map((lbl, i) => (
                <text
                  key={i}
                  x={lbl.x}
                  y="250"
                  textAnchor="middle"
                  className="fill-fg-subtle text-[10px] select-none font-mono"
                >
                  {lbl.label}
                </text>
              ))}
            </svg>

            {/* Tooltip khi hover mốc */}
            {hoveredPoint && (
              <div
                className="pointer-events-none absolute z-10 rounded-card border border-line bg-surface/95 px-3 py-2 text-xs shadow-xl backdrop-blur-sm -translate-x-1/2 -translate-y-full"
                style={{
                  left: `${(hoveredPoint.x / 720) * 100}%`,
                  top: `${Math.max(10, (hoveredPoint.y / 260) * 100 - 8)}%`,
                }}
              >
                <p className="font-bold text-fg">{hoveredPoint.date} ({hoveredPoint.label})</p>
                <div className="mt-1 space-y-0.5 text-[11px]">
                  <p className="text-success font-semibold">● Lượt xem: {hoveredPoint.val}</p>
                  <p className="text-accent font-semibold">● Phiên truy cập: {hoveredPoint.sessionVal ?? 0}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Recent Activity & Kiểm duyệt bình luận */}
        <div className="rounded-panel border border-line bg-surface p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-fg">Hoạt động gần đây</h2>
              <p className="text-xs text-fg-muted">Tương tác và bình luận mới nhất</p>
            </div>
            <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-bold text-success border border-success/30">
              Trực tiếp
            </span>
          </div>

          <div className="mt-4 flex-1 space-y-3.5 overflow-y-auto max-h-[380px] pr-1">
            {(!data?.recentActivity || data.recentActivity.length === 0) ? (
              <p className="py-12 text-center text-xs text-fg-muted">Chưa có hoạt động tương tác nào.</p>
            ) : (
              data.recentActivity.map((act) => {
                const isLike = act.type === 'like';
                const initial = (act.authorName || 'K').charAt(0).toUpperCase();
                return (
                  <div
                    key={act.id}
                    className={`rounded-control border p-3 transition-colors duration-fast ${
                      act.hidden ? 'border-warning/40 bg-warning-soft/10 opacity-75' : 'border-line/70 bg-surface-muted/40 hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isLike
                            ? 'bg-success/20 text-success'
                            : act.hidden
                            ? 'bg-warning/20 text-warning'
                            : 'bg-chart-violet/20 text-chart-violet'
                        }`}
                      >
                        {initial}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-1">
                          <p className="truncate text-xs font-bold text-fg">
                            {act.authorName || 'Khách tham quan'}
                          </p>
                          <span className="shrink-0 text-[10px] text-fg-subtle">
                            {formatRelativeTime(act.createdAt)}
                          </span>
                        </div>

                        <p className="mt-0.5 text-xs text-fg-secondary">
                          {isLike ? 'Đã thích tác phẩm' : 'Đã bình luận về'}{' '}
                          <span className="font-semibold text-fg">“{act.imageTitle}”</span>
                        </p>

                        {!isLike && act.content && (
                          <div className="mt-2 rounded-control border-l-2 border-line bg-surface p-2 text-xs text-fg italic select-text">
                            {act.content}
                          </div>
                        )}

                        {/* Thao tác kiểm duyệt bình luận */}
                        {!isLike && (
                          <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2 text-[11px]">
                            <span className="text-fg-subtle font-medium">
                              {act.hidden ? (
                                <span className="rounded bg-warning/20 px-1.5 py-0.5 text-warning font-bold">Đang ẩn</span>
                              ) : (
                                <span className="text-success font-medium">Công khai</span>
                              )}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={modifyingId === act.id}
                                onClick={() => handleModerate(act, act.hidden ? 'show' : 'hide')}
                                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-semibold transition-colors duration-fast ${focusRing} ${
                                  act.hidden
                                    ? 'bg-success/15 text-success hover:bg-success/25'
                                    : 'bg-surface border border-line text-fg-muted hover:text-fg'
                                }`}
                                title={act.hidden ? 'Hiển thị lại bình luận' : 'Tạm ẩn bình luận này'}
                              >
                                {act.hidden ? <Eye className="h-3 w-3" aria-hidden="true" /> : <EyeOff className="h-3 w-3" aria-hidden="true" />}
                                <span>{act.hidden ? 'Hiện' : 'Ẩn'}</span>
                              </button>

                              <button
                                type="button"
                                disabled={modifyingId === act.id}
                                onClick={() => {
                                  if (confirm('Bạn có chắc muốn xoá hoàn toàn bình luận này không?')) {
                                    handleModerate(act, 'delete');
                                  }
                                }}
                                className={`inline-flex items-center gap-1 rounded bg-surface border border-warning/40 px-2 py-1 font-semibold text-warning-foreground hover:bg-warning-soft/20 transition-colors duration-fast ${focusRing}`}
                                title="Xoá vĩnh viễn"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                <span>Xoá</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 4. Hàng đáy: Tác phẩm tương tác cao nhất & Dung lượng lưu trữ (Storage) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Bảng Top Exhibits */}
        <div className="rounded-panel border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-fg">Tác phẩm được tương tác nhiều nhất</h2>
              <p className="text-xs text-fg-muted">Xếp hạng theo lượt xem, lượt thích và bình luận</p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('exhibits')}
                className="text-xs font-bold text-success hover:underline"
              >
                Quản lý ảnh →
              </button>
            )}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-bold uppercase tracking-wider text-fg-muted">
                  <th scope="col" className="pb-3 pr-4">Tác phẩm</th>
                  <th scope="col" className="pb-3 px-3">Danh mục</th>
                  <th scope="col" className="pb-3 px-3 text-right">Lượt xem</th>
                  <th scope="col" className="pb-3 px-3 text-right">Thích</th>
                  <th scope="col" className="pb-3 pl-3 text-right">Bình luận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {(!data?.topExhibits || data.topExhibits.length === 0) ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-fg-muted">
                      Chưa có tác phẩm nào được tương tác.
                    </td>
                  </tr>
                ) : (
                  data.topExhibits.map((item) => (
                    <tr key={item.imageId} className="hover:bg-surface-hover/60 transition-colors duration-fast">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-control border border-line bg-surface-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.thumbUrl}
                              alt={item.title}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-fg">{item.title}</p>
                            <p className="text-[11px] text-fg-subtle truncate">ID: {item.imageId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="rounded bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-fg-secondary border border-line">
                          {item.tag || 'Chung'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-fg">
                        {item.views.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-success">
                        {item.likesCount.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 pl-3 text-right font-semibold text-accent">
                        {item.commentsCount.toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Thẻ Storage Gentelella v4 */}
        <div className="rounded-panel border border-line bg-surface p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="border-b border-line pb-4">
              <h2 className="text-base font-bold text-fg">Dung lượng lưu trữ (Storage)</h2>
              <p className="text-xs text-fg-muted">Phân bổ bộ nhớ trên máy chủ</p>
            </div>

            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-fg-muted">Tổng dung lượng sử dụng</span>
                <span className="text-xl font-black text-fg">{formatBytes(storage.totalBytes)}</span>
              </div>

              {/* Thanh phân mảnh 3 màu */}
              <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-surface-muted border border-line">
                <div
                  className="bg-success transition-all duration-normal"
                  style={{ width: `${uploadsPct}%` }}
                  title={`Ảnh tải lên: ${uploadsPct}%`}
                />
                <div
                  className="bg-accent transition-all duration-normal"
                  style={{ width: `${dataPct}%` }}
                  title={`Dữ liệu JSON: ${dataPct}%`}
                />
                <div
                  className="bg-warning transition-all duration-normal"
                  style={{ width: `${backupsPct}%` }}
                  title={`Sao lưu: ${backupsPct}%`}
                />
              </div>

              {/* Bảng phân bổ chi tiết */}
              <div className="mt-6 space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
                    <span className="font-semibold text-fg">Ảnh trưng bày & Panorama</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-fg">{formatBytes(storage.uploadsBytes)}</span>
                    <span className="text-fg-subtle text-[11px]">({uploadsPct}%)</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                    <span className="font-semibold text-fg">Dữ liệu JSON & CSDL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-fg">{formatBytes(storage.dataBytes)}</span>
                    <span className="text-fg-subtle text-[11px]">({dataPct}%)</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-warning" aria-hidden="true" />
                    <span className="font-semibold text-fg">Bản sao lưu dự phòng</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-fg">{formatBytes(storage.backupsBytes)}</span>
                    <span className="text-fg-subtle text-[11px]">({backupsPct}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-control border border-line bg-surface-muted p-3 text-[11px] text-fg-muted">
            Hệ thống tự động sao lưu cấu hình định kỳ. Bạn có thể dọn dẹp hoặc xuất bản sao lưu trong mục <span className="font-bold text-fg">Sao lưu</span>.
          </div>
        </div>
      </div>
    </div>
  );
}
