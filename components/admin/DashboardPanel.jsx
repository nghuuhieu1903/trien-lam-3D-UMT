'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Eye,
  EyeOff,
  Heart,
  MessageSquare,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { getDashboard, moderateComment } from '../../lib/admin/api.js';
import { AreaChart, Gauge, Sparkline } from './charts.jsx';
import { btnPrimary, btnSecondary, focusRing, segmentCls, segmentedCls } from './ui.js';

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

function greeting(hour) {
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

const RANGES = [
  { id: '7d', label: '7 ngày' },
  { id: '30d', label: '30 ngày' },
  { id: '90d', label: '90 ngày' },
];

const num = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const cardCls = 'min-w-0 rounded-panel border border-line bg-surface p-5';

function CardHead({ title, note, children }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-fg">{title}</h2>
        {note && <p className="text-[13px] text-fg-muted">{note}</p>}
      </div>
      {children}
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="admin-inset rounded-control px-3 py-2.5">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-base font-bold tabular-nums text-fg">{value}</dd>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note, change, trend }) {
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <section className={`${cardCls} relative overflow-hidden pb-14`}>
      <div className="mb-3 flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/15 text-brand">
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        {change !== undefined && (
          <span className="inline-flex items-center gap-1 admin-inset rounded-full px-2.5 py-0.5 text-xs font-bold text-fg" title="So với 7 ngày trước đó">
            <Arrow className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{change < 0 ? 'Giảm' : 'Tăng'}</span>
            {num(Math.abs(change))}%
          </span>
        )}
      </div>
      <p className="text-[26px] font-bold leading-tight tracking-tight tabular-nums text-fg">{num(value)}</p>
      <h2 className="text-sm font-bold text-fg">{label}</h2>
      <p className="text-[13px] text-fg-muted">{note}</p>
      <Sparkline values={trend} />
    </section>
  );
}

export default function DashboardPanel({ initialData = null, onNavigate }) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState('30d'); // 7d | 30d | 90d
  const [modifyingId, setModifyingId] = useState(null);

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

  const sumOf = (key) => seriesPoints.reduce((total, d) => total + (Number(d[key]) || 0), 0);
  const busiest = seriesPoints.reduce((a, b) => ((b.pageViews || 0) > (a?.pageViews || 0) ? b : a), null);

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
  const storageParts = [
    { label: 'Ảnh trưng bày và panorama', bytes: storage.uploadsBytes, color: 'bg-brand' },
    { label: 'Dữ liệu', bytes: storage.dataBytes, color: 'bg-accent' },
    { label: 'Bản sao lưu', bytes: storage.backupsBytes, color: 'bg-warning' },
  ].map((p) => ({ ...p, pct: Math.round(((p.bytes || 0) / totalStorage) * 100) }));
  const now = new Date();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-bold text-fg">{greeting(now.getHours())}</h1>
          <p className="mt-0.5 text-sm text-fg-secondary">
            {now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={loadData} disabled={loading} className={`${btnSecondary} gap-2 text-sm`}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
          <button type="button" onClick={handleDownloadCsv} disabled={!data} className={`${btnPrimary} gap-2 text-sm`}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Xuất báo cáo CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-control border border-warning bg-warning-soft p-4 text-sm font-semibold text-warning-foreground">
          {error}
        </div>
      )}

      {/* Biểu đồ truy cập + đồng hồ khung tranh */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2.1fr)_minmax(250px,1fr)]">
        <section className={`${cardCls} flex flex-col`}>
          <CardHead title="Truy cập không gian ảo" note="Số lượt mỗi ngày">
            <div role="group" aria-label="Khoảng thời gian" className={segmentedCls}>
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setTimeRange(r.id)}
                  aria-pressed={timeRange === r.id}
                  className={`${segmentCls(timeRange === r.id)} min-h-8 text-[13px]`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </CardHead>
          <div className="mb-2 flex flex-wrap gap-4 text-[13px] text-fg-secondary">
            <span className="flex items-center gap-2">
              <span className="h-0.5 w-5 rounded-full bg-brand" aria-hidden="true" />
              Lượt xem trang
            </span>
            <span className="flex items-center gap-2">
              <span className="w-5 border-t-2 border-dashed border-accent" aria-hidden="true" />
              Phiên tham quan
            </span>
          </div>
          <AreaChart points={seriesPoints} build={buildChartPaths} />
          <dl className="mt-auto grid grid-cols-2 gap-2.5 pt-4 lg:grid-cols-4">
            <Fact label="Lượt xem trang" value={num(sumOf('pageViews'))} />
            <Fact label="Phiên tham quan" value={num(sumOf('sessions'))} />
            <Fact label="Ngày đông nhất" value={busiest?.label ?? 'Chưa có'} />
            <Fact label="Trung bình mỗi phiên" value={`${num(kpis.avgSessionMin)} phút`} />
          </dl>
        </section>

        <section className={`${cardCls} flex flex-col`}>
          <CardHead title="Ảnh đang trưng bày" note="Số khung đã treo so với kho ảnh" />
          <Gauge percent={kpis.fillRatePct} caption={`${num(kpis.assignedFrames)} khung đã treo ảnh`} />
          <dl className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
            <Fact label="Khung đã treo" value={num(kpis.assignedFrames)} />
            <Fact label="Ảnh trong kho" value={num(kpis.totalImages)} />
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Khách tham quan" value={kpis.totalVisitors} note={`${num(kpis.newVisitors7d)} khách trong 7 ngày`} change={kpis.visitorsDeltaPct} trend={kpis.visitorsSparkline} />
        <StatCard icon={Eye} label="Lượt xem trang" value={kpis.totalPageViews} note="Tất cả các ngày" change={kpis.pageViewsDeltaPct} trend={data?.series?.['7d']?.map((d) => d.pageViews || 0)} />
        <StatCard icon={Heart} label="Lượt thích" value={kpis.totalLikes} note={`${num(kpis.likesToday)} lượt hôm nay`} trend={kpis.likesSparkline} />
        <StatCard icon={MessageSquare} label="Bình luận" value={kpis.totalComments} note={`${num(kpis.commentsToday)} hôm nay, ${num(kpis.pendingOrHiddenComments)} đang ẩn`} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className={cardCls}>
          <CardHead title="Tác phẩm được quan tâm nhất" note="Theo lượt xem, lượt thích và bình luận">
            {onNavigate && (
              <button type="button" onClick={() => onNavigate('exhibits')} className={`${btnSecondary} text-sm`}>
                Quản lý ảnh
              </button>
            )}
          </CardHead>
          {!data?.topExhibits?.length ? (
            <p className="py-8 text-center text-sm text-fg-muted">Chưa có tác phẩm nào được tương tác.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-line text-[13px] text-fg-muted">
                    <th scope="col" className="py-2.5 pr-3 font-semibold">Tác phẩm</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Danh mục</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">Lượt xem</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">Thích</th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right font-semibold">Bình luận</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.topExhibits.map((item) => (
                    <tr key={item.imageId}>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.thumbUrl} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-control bg-surface-muted object-cover" />
                          <p className="line-clamp-2 min-w-[8rem] font-semibold [overflow-wrap:anywhere] text-fg">{item.title}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-block whitespace-nowrap admin-inset rounded-full px-3 py-0.5 text-[13px] font-semibold text-fg-secondary">
                          {item.tag || 'Chung'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-fg">{num(item.views)}</td>
                      <td className="px-3 py-2.5 text-right text-fg">{num(item.likesCount)}</td>
                      <td className="py-2.5 pl-3 text-right text-fg">{num(item.commentsCount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={cardCls}>
          <CardHead title="Hoạt động gần đây" note="Lượt thích và bình luận mới nhất" />
          {!data?.recentActivity?.length ? (
            <p className="py-8 text-center text-sm text-fg-muted">Chưa có hoạt động nào.</p>
          ) : (
            <ul className="max-h-[420px] divide-y divide-line overflow-y-auto pr-1">
              {data.recentActivity.map((act) => {
                const isLike = act.type === 'like';
                const busy = modifyingId === act.id;
                return (
                  <li key={act.id} className="flex items-start gap-3 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/15 text-sm font-bold text-brand" aria-hidden="true">
                      {(act.authorName || 'K').charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate font-bold text-fg">{act.authorName || 'Khách tham quan'}</p>
                        <span className="shrink-0 text-xs text-fg-muted">{formatRelativeTime(act.createdAt)}</span>
                      </div>
                      <p className="text-fg-secondary">
                        {isLike ? 'Đã thích' : 'Đã bình luận về'} “{act.imageTitle}”
                      </p>
                      {!isLike && act.content && (
                        <p className={`mt-1.5 select-text break-words admin-inset rounded-control px-3 py-2 text-fg ${act.hidden ? 'opacity-70' : ''}`}>
                          {act.content}
                        </p>
                      )}
                      {!isLike && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleModerate(act, act.hidden ? 'show' : 'hide')}
                            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 font-semibold text-fg hover:bg-surface-hover disabled:opacity-50 ${focusRing}`}
                          >
                            {act.hidden ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                            {act.hidden ? 'Hiện lại' : 'Ẩn'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (confirm('Xoá vĩnh viễn bình luận này?')) handleModerate(act, 'delete');
                            }}
                            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 font-semibold text-warning-foreground hover:bg-warning-soft disabled:opacity-50 ${focusRing}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Xoá
                          </button>
                          {act.hidden && <span className="font-semibold text-warning">Đang ẩn với khách</span>}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className={cardCls}>
        <CardHead title="Dung lượng lưu trữ" note={`Đang dùng ${formatBytes(storage.totalBytes)} trên máy chủ`} />
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          {storageParts.map((p) => (
            <div key={p.label} className={p.color} style={{ width: `${p.pct}%` }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {storageParts.map((p) => (
            <li key={p.label} className="flex items-center gap-2 text-fg-secondary">
              <span className={`h-2.5 w-2.5 rounded-full ${p.color}`} aria-hidden="true" />
              {p.label}
              <strong className="tabular-nums text-fg">{formatBytes(p.bytes)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
