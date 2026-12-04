import { createElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, CheckCircle2, Clock, DollarSign,
  Eye, Info, Megaphone, Minus, Monitor, Palette, RefreshCw, ShoppingBag, ShoppingCart,
  Smartphone, Table2, Tablet, TrendingUp, UserCheck, Users, XCircle, Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { analyticsAPI } from '../../services/api';

// ── Formatting ───────────────────────────────────────────────────────────────
const periods = [['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['365d', '12 months']];
const periodNames = { '7d': '7 days', '30d': '30 days', '90d': '90 days', '365d': '12 months' };
const money = value => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const moneyShort = value => `$${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: Number(value) >= 1000 ? 0 : 2 })}`;
const compact = value => Number(value || 0).toLocaleString(undefined, { notation: Number(value) >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 });
const number = value => Number(value || 0).toLocaleString();
const pct = value => `${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;
const labelize = value => String(value || '').replaceAll('_', ' ').toLowerCase().replace(/^\w/, letter => letter.toUpperCase());
const day = (value, options = { month: 'short', day: 'numeric' }) => new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });
const share = (value, total) => (total ? (Number(value || 0) / total) * 100 : 0);

// Chart colours: brand accent first, then validated categorical slots (CVD-checked on white).
const SERIES = ['#c2410c', '#2f6fbf', '#0f9a80', '#7a5ad6'];
const ACCENT = '#b45309';
const STATUS = { good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d', neutral: '#a8a29e' };

const trendMetrics = {
  revenue: { label: 'Revenue', key: 'revenue', format: moneyShort, axis: value => `$${compact(value)}`, money: true },
  visitors: { label: 'Visitors', key: 'visitors', format: number, axis: compact },
  views: { label: 'Page views', key: 'views', format: number, axis: compact },
};

// ── Page ─────────────────────────────────────────────────────────────────────
export default function Analytics() {
  const [period, setPeriod] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);
      const response = await analyticsAPI.getComprehensive(period);
      if (requestId === latestRequest.current) setData(response.data);
    } catch (error) {
      if (requestId !== latestRequest.current) return;
      if (error.response?.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      toast.error(error.response?.data?.error || 'Analytics could not be loaded');
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [period]);

  useEffect(() => { load(); }, [load]);

  if (loading && !data) return <LoadingSkeleton />;
  if (!data) return <EmptyState retry={load} />;

  const { overview, timeline, revenue, traffic, funnel, customers, commerce, commissions, marketing } = data;
  const comparison = `vs previous ${periodNames[data.period] || 'period'}`;

  return <div className="space-y-6 pb-10">
    <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[.2em] text-amber-700 font-semibold">Business intelligence</p>
        <h1 className="text-3xl font-serif mt-1">Analytics</h1>
        <p className="text-stone-500 mt-1 text-sm">
          {day(data.range.from, { month: 'short', day: 'numeric', year: 'numeric' })} – {day(data.range.to, { month: 'short', day: 'numeric', year: 'numeric' })}
          <span className="text-stone-300 mx-2">·</span>compared with the previous {periodNames[data.period]}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Reporting period" className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-sm">
          {periods.map(([value, label]) => <button key={value} role="radio" aria-checked={period === value} onClick={() => setPeriod(value)}
            className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${period === value ? 'bg-stone-900 text-white shadow' : 'text-stone-600 hover:bg-stone-100'}`}>{label}</button>)}
        </div>
        <button onClick={load} disabled={loading} className="inline-flex items-center gap-2 px-3.5 py-2 text-sm border border-stone-200 rounded-xl bg-white shadow-sm hover:bg-stone-50 disabled:opacity-60" aria-label="Refresh analytics">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline text-stone-600">Updated {new Date(data.generatedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
        </button>
      </div>
    </header>

    {data.partial && <div role="status" className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <AlertTriangle size={18} className="shrink-0 mt-0.5" />
      <div>
        <p className="font-medium">Some figures may be incomplete</p>
        <p className="text-amber-800/90 mt-0.5">Temporarily unavailable: {data.unavailableMetrics.map(labelize).join(', ')}. Everything else below is current.</p>
      </div>
    </div>}

    <div className={`space-y-6 transition-opacity duration-200 ${loading ? 'opacity-60 pointer-events-none' : ''}`} aria-busy={loading}>
      {/* Headline figures */}
      <div className="grid lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 bg-stone-900 text-white rounded-2xl p-6 flex flex-col overflow-hidden relative">
          <div className="flex items-center justify-between">
            <p className="text-sm text-stone-300 flex items-center gap-2"><DollarSign size={16} /> Total revenue</p>
            <Delta value={overview.trends.revenue} dark />
          </div>
          <p className="text-5xl font-semibold tracking-tight mt-3 font-sans">{moneyShort(overview.revenue)}</p>
          <p className="text-xs text-stone-400 mt-1">{comparison}</p>
          <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-stone-400 text-xs">Artwork orders</p><p className="font-medium mt-0.5">{moneyShort(revenue.orderRevenue)}</p></div>
            <div><p className="text-stone-400 text-xs">Commissions</p><p className="font-medium mt-0.5">{moneyShort(revenue.commissionRevenue)}</p></div>
          </div>
          <Sparkline values={timeline.map(point => point.revenue)} color="#f59e0b" className="mt-auto pt-6 h-24 -mx-6 -mb-6 w-[calc(100%+3rem)]" label="Daily revenue" />
        </section>

        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          <StatTile icon={ShoppingBag} label="Paid orders" value={number(overview.orders)} delta={overview.trends.orders} note={comparison} />
          <StatTile icon={Users} label="Unique visitors" value={number(overview.visitors)} delta={overview.trends.visitors} note={comparison} spark={timeline.map(point => point.visitors)} />
          <StatTile icon={UserCheck} label="New customers" value={number(overview.newCustomers)} delta={overview.trends.customers} note={comparison} />
          <StatTile icon={TrendingUp} label="Visitor conversion" value={pct(overview.conversionRate)} note={`${number(revenue.uniqueBuyers)} buyers from ${number(overview.visitors)} visitors`} />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-stone-200 border border-stone-200 rounded-2xl overflow-hidden">
        <InlineStat label="Average order value" value={money(overview.averageOrderValue)} />
        <InlineStat label="Page views" value={number(traffic.totalViews)} delta={traffic.viewsTrend} />
        <InlineStat label="Views per visitor" value={traffic.averageViewsPerVisitor} />
        <InlineStat label="Verified customers" value={pct(customers.verificationRate)} />
      </div>

      <TrendCard timeline={timeline} />

      <div className="grid xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-7" title="Conversion funnel" subtitle="Tracked shopper journey, from artwork view to purchase" icon={ShoppingCart}>
          <Funnel steps={funnel} />
        </Panel>
        <Panel className="xl:col-span-5" title="Revenue mix" subtitle="Cash received in this period, by source" icon={DollarSign}>
          <SegmentedBar label="Revenue by source" format={moneyShort}
            parts={[{ label: 'Artwork orders', value: revenue.orderRevenue }, { label: 'Commissions', value: revenue.commissionRevenue }]} />
          <div className="grid grid-cols-2 gap-3 mt-6">
            <MiniMetric label="Unique buyers" value={number(revenue.uniqueBuyers)} />
            <MiniMetric label="Commissions awaiting payment" value={number(commerce.outstandingCommissions)} tone={commerce.outstandingCommissions ? 'warning' : undefined} />
          </div>
        </Panel>
      </div>

      <div className="grid xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-7" title="Top pages" subtitle={`Share of ${number(traffic.totalViews)} consented page views`} icon={Eye}>
          <RankedBars rows={traffic.topPages.map(item => ({ label: item.path, value: item.views }))} total={traffic.totalViews} />
        </Panel>
        <Panel className="xl:col-span-5" title="Devices" subtitle="How visitors reach the storefront" icon={Monitor}>
          <SegmentedBar label="Page views by device" format={number}
            parts={[...traffic.devices].sort((a, b) => b.count - a.count).map(item => ({ label: labelize(item.label), value: item.count, icon: deviceIcon(item.label) }))} />
        </Panel>
      </div>

      <div className="grid xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-7" title="Top-selling artworks" subtitle="Ranked by paid order revenue" icon={Palette}>
          <ArtworkTable rows={data.topArtworks} total={revenue.orderRevenue} />
        </Panel>
        <Panel className="xl:col-span-5" title="Customer base" subtitle="Account quality and marketing reach" icon={Users}>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-semibold">{number(customers.total)}</p>
            <p className="text-sm text-stone-500"><b className="text-stone-800">+{number(customers.new)}</b> this period</p>
          </div>
          <div className="space-y-4 mt-5">
            <Meter label="Verified email" value={customers.verified} total={customers.total} />
            <Meter label="Marketing subscribers" value={customers.marketingSubscribers} total={customers.total} />
          </div>
          <div className={`mt-5 flex items-center gap-3 rounded-xl border p-3 text-sm ${commerce.abandonedCartCustomers ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-stone-200 bg-stone-50 text-stone-600'}`}>
            <ShoppingCart size={16} className="shrink-0" />
            <span className="flex-1">Customers with carts idle for over 24 hours</span>
            <b>{number(commerce.abandonedCartCustomers)}</b>
          </div>
        </Panel>
      </div>

      <Panel title="Operational pipeline" subtitle="Where orders and commissions created in this period stand now" icon={CheckCircle2}>
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
          <Pipeline title="Orders" order={['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']} done="DELIVERED" items={commerce.orderStatuses} />
          <Pipeline title="Commissions" order={['PENDING', 'REVIEWING', 'ACCEPTED', 'IN_PROGRESS', 'REVISION', 'COMPLETED', 'CANCELLED']} done="COMPLETED" items={commissions.statuses} />
        </div>
      </Panel>

      <div className="grid xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-7" title="Campaign engagement" subtitle={`${number(marketing.campaigns)} ${marketing.campaigns === 1 ? 'campaign' : 'campaigns'} sent in this period`} icon={Megaphone}>
          {marketing.campaigns ? <>
            <div className="space-y-4">
              <Meter label="Delivered" detail={`${number(marketing.delivered)} of ${number(marketing.recipients)} recipients`} value={marketing.delivered} total={marketing.recipients} />
              <Meter label="Opened" detail={`${number(marketing.opened)} of delivered`} value={marketing.opened} total={marketing.delivered} />
              <Meter label="Clicked" detail={`${number(marketing.clicked)} of delivered`} value={marketing.clicked} total={marketing.delivered} />
            </div>
            <p className="text-xs text-stone-500 mt-5">{number(marketing.unsubscribed)} unsubscribed ({pct(share(marketing.unsubscribed, marketing.delivered))} of delivered)</p>
          </> : <NoData text="No campaigns were sent in this period." />}
        </Panel>
        <Panel className="xl:col-span-5" title="Automation health" subtitle="Lifecycle emails processed in this period" icon={Zap}>
          <div className="space-y-2">
            <HealthRow icon={CheckCircle2} color={STATUS.good} label="Sent" value={marketing.automations.sent} />
            <HealthRow icon={Clock} color={STATUS.neutral} label="Pending" value={marketing.automations.pending} />
            <HealthRow icon={XCircle} color={STATUS.critical} label="Failed" value={marketing.automations.failed} alert={marketing.automations.failed > 0} />
          </div>
          {marketing.automations.failed > 0 && <p className="text-xs text-red-700 mt-4">Failed deliveries need attention — check the Marketing automations log.</p>}
        </Panel>
      </div>

      <p className="flex gap-2 text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded-xl p-4">
        <Info size={14} className="shrink-0 mt-px" />
        <span>Traffic and funnel figures include only visitors who consented to optional analytics. Revenue counts fully paid orders and recorded commission payments. Last refreshed {new Date(data.generatedAt).toLocaleString()}.</span>
      </p>
    </div>
  </div>;
}

// ── Layout pieces ────────────────────────────────────────────────────────────
function Panel({ title, subtitle, icon, children, className = '', actions }) {
  return <section className={`bg-white border border-stone-200 rounded-2xl p-5 lg:p-6 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div className="flex gap-3">
        <span className="p-2 bg-amber-50 text-amber-800 rounded-lg h-fit">{createElement(icon, { size: 17 })}</span>
        <div><h2 className="font-semibold text-stone-900">{title}</h2><p className="text-xs text-stone-500 mt-0.5">{subtitle}</p></div>
      </div>
      {actions}
    </div>
    {children}
  </section>;
}

function Delta({ value, dark = false }) {
  if (value === undefined || value === null) return null;
  const flat = Number(value) === 0;
  const up = value > 0;
  const tone = flat ? (dark ? 'bg-white/10 text-stone-300' : 'bg-stone-100 text-stone-600')
    : up ? (dark ? 'bg-emerald-400/15 text-emerald-300' : 'bg-emerald-50 text-emerald-700')
      : (dark ? 'bg-red-400/15 text-red-300' : 'bg-red-50 text-red-700');
  return <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}
    aria-label={flat ? 'No change' : `${up ? 'Up' : 'Down'} ${Math.abs(value)} percent`}>
    {createElement(flat ? Minus : up ? ArrowUpRight : ArrowDownRight, { size: 13, 'aria-hidden': true })}{flat ? '0%' : pct(Math.abs(value))}
  </span>;
}

function StatTile({ icon, label, value, delta, note, spark }) {
  return <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col">
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm text-stone-500 flex items-center gap-2">{createElement(icon, { size: 16, className: 'text-amber-700' })}{label}</p>
      <Delta value={delta} />
    </div>
    <div className="flex items-end justify-between gap-4 mt-3">
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
      {spark && <Sparkline values={spark} color="#a8a29e" className="h-9 w-28" label={`Daily ${label.toLowerCase()}`} />}
    </div>
    <p className="text-xs text-stone-400 mt-auto pt-2">{note}</p>
  </div>;
}

const InlineStat = ({ label, value, delta }) => <div className="bg-white px-5 py-4">
  <p className="text-xs text-stone-500">{label}</p>
  <div className="flex items-center gap-2 mt-1"><p className="text-lg font-semibold">{value}</p><Delta value={delta} /></div>
</div>;

const MiniMetric = ({ label, value, tone }) => <div className={`rounded-xl border p-3 ${tone === 'warning' ? 'bg-amber-50 border-amber-200' : 'bg-stone-50 border-stone-200'}`}>
  <p className="text-xs text-stone-500">{label}</p><p className="font-semibold mt-1">{value}</p>
</div>;

const NoData = ({ text = 'No data in this period.' }) => <div className="text-sm text-stone-400 py-8 text-center border border-dashed border-stone-200 rounded-xl">{text}</div>;

// ── Charts ───────────────────────────────────────────────────────────────────
function useElementWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function niceScale(max, integer) {
  const target = 4;
  if (!(max > 0)) return { top: integer ? 4 : 100, ticks: integer ? [0, 1, 2, 3, 4] : [0, 25, 50, 75, 100] };
  const raw = max / target;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  let step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10) * magnitude;
  if (integer) step = Math.max(1, Math.ceil(step));
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step) };
}

function Sparkline({ values, color, className = '', label }) {
  const gradientId = useId();
  if (values.length < 2) return null;
  const max = Math.max(...values, 0);
  const points = values.map((value, index) => [(index / (values.length - 1)) * 100, max ? 38 - (value / max) * 34 : 38]);
  const line = points.map(([x, y]) => `${x},${y}`).join(' ');
  return <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={className} role="img" aria-label={`${label} trend`}>
    <defs><linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".25" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    <polygon points={`0,40 ${line} 100,40`} fill={`url(#${gradientId})`} />
    <polyline points={line} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>;
}

function TrendCard({ timeline }) {
  const [metricKey, setMetricKey] = useState('revenue');
  const [view, setView] = useState('chart');
  const metric = trendMetrics[metricKey];
  const values = timeline.map(point => Number(point[metric.key] || 0));
  const total = values.reduce((sum, value) => sum + value, 0);
  const peakIndex = values.reduce((best, value, index) => (value > values[best] ? index : best), 0);
  const activeDays = values.filter(Boolean).length;

  const controls = <div className="flex flex-wrap items-center gap-2">
    <div role="tablist" aria-label="Trend metric" className="inline-flex rounded-lg bg-stone-100 p-0.5">
      {Object.entries(trendMetrics).map(([key, item]) => <button key={key} role="tab" aria-selected={metricKey === key} onClick={() => setMetricKey(key)}
        className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${metricKey === key ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500 hover:text-stone-800'}`}>{item.label}</button>)}
    </div>
    <button onClick={() => setView(view === 'chart' ? 'table' : 'chart')} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50" aria-pressed={view === 'table'}>
      {view === 'chart' ? <><Table2 size={13} /> Table</> : <><BarChart3 size={13} /> Chart</>}
    </button>
  </div>;

  return <Panel title="Performance trend" subtitle={`Daily ${metric.label.toLowerCase()} across the selected period`} icon={TrendingUp} actions={controls}>
    <div className="flex flex-wrap gap-x-8 gap-y-2 mb-4 text-sm">
      <div><p className="text-xs text-stone-500">Period total</p><p className="font-semibold text-lg">{metric.money ? money(total) : number(total)}</p></div>
      <div><p className="text-xs text-stone-500">Daily average</p><p className="font-semibold text-lg">{metric.format(timeline.length ? total / timeline.length : 0)}</p></div>
      <div><p className="text-xs text-stone-500">Best day</p><p className="font-semibold text-lg">{total ? <>{metric.format(values[peakIndex])} <span className="text-xs font-normal text-stone-500">on {day(timeline[peakIndex].date)}</span></> : '—'}</p></div>
      <div><p className="text-xs text-stone-500">Active days</p><p className="font-semibold text-lg">{activeDays} <span className="text-xs font-normal text-stone-500">of {timeline.length}</span></p></div>
    </div>
    {view === 'chart'
      ? <LineChart points={timeline} metric={metric} />
      : <div className="max-h-80 overflow-auto rounded-xl border border-stone-200">
        <table className="w-full text-sm tabular-nums">
          <thead className="sticky top-0 bg-stone-50 text-stone-500"><tr><th className="text-left font-medium px-4 py-2">Date</th>{Object.values(trendMetrics).map(item => <th key={item.key} className="text-right font-medium px-4 py-2">{item.label}</th>)}</tr></thead>
          <tbody>{[...timeline].reverse().map(point => <tr key={point.date} className="border-t border-stone-100">
            <td className="px-4 py-2">{day(point.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td>
            {Object.values(trendMetrics).map(item => <td key={item.key} className="px-4 py-2 text-right">{item.format(point[item.key])}</td>)}
          </tr>)}</tbody>
        </table>
      </div>}
  </Panel>;
}

function LineChart({ points, metric }) {
  const [containerRef, width] = useElementWidth();
  const [active, setActive] = useState(null);
  const height = 260;
  const values = points.map(point => Number(point[metric.key] || 0));
  const { top, ticks } = niceScale(Math.max(...values, 0), !metric.money);
  const tickLabels = ticks.map(metric.axis);
  const marginLeft = Math.max(...tickLabels.map(label => label.length)) * 7 + 14;
  const margin = { top: 12, right: 14, bottom: 28, left: marginLeft };
  const innerWidth = Math.max(width - margin.left - margin.right, 0);
  const innerHeight = height - margin.top - margin.bottom;
  const x = index => margin.left + (points.length > 1 ? (index / (points.length - 1)) * innerWidth : innerWidth / 2);
  const y = value => margin.top + innerHeight - (value / top) * innerHeight;
  const line = values.map((value, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join('');
  const area = `${line}L${x(values.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
  const labelCount = Math.max(2, Math.min(points.length, Math.floor(innerWidth / 84)));
  const xLabels = [...new Set(Array.from({ length: labelCount }, (_, index) => Math.round((index / (labelCount - 1)) * (points.length - 1))))];
  const empty = values.every(value => value === 0);

  const pick = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - margin.left) / (innerWidth || 1);
    setActive(Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1)))));
  };
  const onKeyDown = event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    setActive(current => {
      const from = current ?? points.length - 1;
      if (event.key === 'Home') return 0;
      if (event.key === 'End') return points.length - 1;
      return Math.min(points.length - 1, Math.max(0, from + (event.key === 'ArrowRight' ? 1 : -1)));
    });
  };

  const activePoint = active !== null ? points[active] : null;
  const tooltipLeft = active !== null ? x(active) : 0;
  const flip = tooltipLeft > width - 180;

  return <div ref={containerRef} className="relative select-none">
    {width > 0 && <svg width={width} height={height} className="block outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg" tabIndex={0}
      role="img" aria-label={`${metric.label} by day. Use arrow keys to read each day.`}
      onPointerMove={pick} onPointerLeave={() => setActive(null)} onKeyDown={onKeyDown}
      onFocus={() => setActive(current => current ?? points.length - 1)} onBlur={() => setActive(null)}>
      {ticks.map((tick, index) => <g key={tick}>
        <line x1={margin.left} x2={width - margin.right} y1={y(tick)} y2={y(tick)} stroke={index ? '#efedeb' : '#d6d3d1'} />
        <text x={margin.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" fontSize="11" fill="#78716c" style={{ fontVariantNumeric: 'tabular-nums' }}>{tickLabels[index]}</text>
      </g>)}
      {xLabels.map(index => <text key={index} x={x(index)} y={height - 8} fontSize="11" fill="#78716c"
        textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}>{day(points[index].date)}</text>)}
      {!empty && <>
        <path d={area} fill={ACCENT} fillOpacity="0.1" />
        <path d={line} fill="none" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(values.length - 1)} cy={y(values.at(-1))} r="4" fill={ACCENT} stroke="#fff" strokeWidth="2" />
      </>}
      {activePoint && <>
        <line x1={x(active)} x2={x(active)} y1={margin.top} y2={margin.top + innerHeight} stroke="#a8a29e" />
        <circle cx={x(active)} cy={y(values[active])} r="5" fill={ACCENT} stroke="#fff" strokeWidth="2" />
      </>}
    </svg>}
    {empty && width > 0 && <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-stone-400 pointer-events-none">No {metric.label.toLowerCase()} recorded in this period.</p>}
    {activePoint && <div aria-live="polite" className="absolute top-2 pointer-events-none rounded-lg bg-stone-900 text-white px-3 py-2 shadow-lg text-xs min-w-[150px]"
      style={flip ? { right: width - tooltipLeft + 12 } : { left: tooltipLeft + 12 }}>
      <p className="text-stone-400">{day(activePoint.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
      <p className="text-base font-semibold mt-0.5">{metric.money ? money(activePoint[metric.key]) : number(activePoint[metric.key])}</p>
      <p className="text-stone-300 mt-1 flex items-center gap-1.5"><i className="inline-block w-3 h-0.5 rounded" style={{ background: '#f59e0b' }} />{metric.label}</p>
      {Object.values(trendMetrics).filter(item => item.key !== metric.key).map(item => <p key={item.key} className="text-stone-400 mt-0.5">{item.label}: <span className="text-stone-200">{item.format(activePoint[item.key])}</span></p>)}
    </div>}
  </div>;
}

function Funnel({ steps }) {
  if (!steps.length || !steps[0].count) return <NoData text="No tracked shopping activity in this period." />;
  const drops = steps.slice(1).map(step => 100 - step.rateFromPrevious);
  const worst = drops.indexOf(Math.max(...drops)) + 1;
  return <ol className="space-y-1">
    {steps.map((step, index) => <li key={step.key}>
      {index > 0 && <div className={`flex items-center gap-2 pl-3 py-1.5 text-xs ${index === worst && drops[index - 1] > 0 ? 'text-amber-800' : 'text-stone-500'}`}>
        <span className="w-px h-4 bg-stone-300" aria-hidden="true" />
        <ArrowDownRight size={13} aria-hidden="true" />
        <span><b className="font-semibold">{pct(step.rateFromPrevious)}</b> continued</span>
        {index === worst && drops[index - 1] > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-medium"><AlertTriangle size={11} /> Biggest drop-off</span>}
      </div>}
      <div className="grid grid-cols-[minmax(110px,160px)_1fr_auto] items-center gap-3">
        <span className="text-sm text-stone-700">{step.label}</span>
        <div className="h-6 rounded bg-stone-100 overflow-hidden" title={`${step.label}: ${number(step.count)} (${pct(step.rateFromTop)} of views)`}>
          <div className="h-full rounded-r" style={{ width: `${Math.max(step.count ? 1 : 0, Math.min(step.rateFromTop, 100))}%`, background: ACCENT, opacity: 1 - index * 0.15 }} />
        </div>
        <span className="text-sm tabular-nums text-right min-w-[88px]"><b>{number(step.count)}</b> <span className="text-xs text-stone-400">{pct(step.rateFromTop)}</span></span>
      </div>
    </li>)}
  </ol>;
}

function SegmentedBar({ parts, format, label }) {
  const total = parts.reduce((sum, part) => sum + Number(part.value || 0), 0);
  if (!total) return <NoData />;
  return <div>
    <div className="flex h-7 gap-[2px]" role="img" aria-label={`${label}: ${parts.map(part => `${part.label} ${format(part.value)} (${pct(share(part.value, total))})`).join(', ')}`}>
      {parts.map((part, index) => part.value > 0 && <div key={part.label} className="rounded flex items-center px-2 text-[11px] font-semibold text-white overflow-hidden transition hover:brightness-110"
        style={{ width: `${share(part.value, total)}%`, background: SERIES[index] || STATUS.neutral }} title={`${part.label}: ${format(part.value)} (${pct(share(part.value, total))})`}>
        {share(part.value, total) >= 14 && <span>{Math.round(share(part.value, total))}%</span>}
      </div>)}
    </div>
    <ul className="mt-5 space-y-2.5">
      {parts.map((part, index) => <li key={part.label} className="flex items-center gap-3 text-sm">
        <i className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: SERIES[index] || STATUS.neutral }} aria-hidden="true" />
        {part.icon && createElement(part.icon, { size: 15, className: 'text-stone-400 shrink-0' })}
        <span className="flex-1 text-stone-700">{part.label}</span>
        <span className="text-xs text-stone-400 tabular-nums">{pct(share(part.value, total))}</span>
        <b className="tabular-nums min-w-[72px] text-right">{format(part.value)}</b>
      </li>)}
    </ul>
  </div>;
}

function RankedBars({ rows, total }) {
  if (!rows.length) return <NoData />;
  const max = Math.max(...rows.map(item => item.value), 1);
  return <ol className="space-y-3">
    {rows.map((item, index) => <li key={item.label} className="grid grid-cols-[20px_1fr_auto] gap-x-3 items-center">
      <span className="text-xs text-stone-400 tabular-nums">{index + 1}</span>
      <div className="min-w-0">
        <p className="text-sm truncate font-mono text-stone-700" title={item.label}>{item.label}</p>
        <div className="h-2 mt-1.5 rounded-full bg-stone-100"><div className="h-full rounded-full bg-stone-700" style={{ width: `${(item.value / max) * 100}%` }} /></div>
      </div>
      <div className="text-right tabular-nums"><b className="text-sm">{number(item.value)}</b><p className="text-[11px] text-stone-400">{pct(share(item.value, total))}</p></div>
    </li>)}
  </ol>;
}

function ArtworkTable({ rows, total }) {
  if (!rows.length) return <NoData text="No artwork sales in this period." />;
  const max = Math.max(...rows.map(item => item.revenue), 1);
  return <div className="overflow-x-auto -mx-1">
    <table className="w-full text-sm">
      <thead><tr className="text-xs text-stone-500 border-b border-stone-200">
        <th className="text-left font-medium py-2 px-1 w-8">#</th>
        <th className="text-left font-medium py-2 px-1">Artwork</th>
        <th className="text-right font-medium py-2 px-1">Sales</th>
        <th className="text-right font-medium py-2 px-1">Revenue</th>
        <th className="font-medium py-2 px-1 w-28 hidden sm:table-cell"><span className="sr-only">Share</span></th>
      </tr></thead>
      <tbody>{rows.map((item, index) => <tr key={`${item.id}-${index}`} className="border-b border-stone-100 last:border-0 hover:bg-stone-50">
        <td className="py-3 px-1 text-stone-400 tabular-nums">{index + 1}</td>
        <td className="py-3 px-1 font-medium max-w-[220px] truncate" title={item.title}>{item.title}</td>
        <td className="py-3 px-1 text-right tabular-nums">{number(item.sales)}</td>
        <td className="py-3 px-1 text-right tabular-nums font-semibold">{money(item.revenue)}</td>
        <td className="py-3 px-1 hidden sm:table-cell">
          <div className="h-2 rounded-full bg-stone-100" title={`${pct(share(item.revenue, total))} of order revenue`}><div className="h-full rounded-full" style={{ width: `${(item.revenue / max) * 100}%`, background: ACCENT }} /></div>
        </td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function Meter({ label, detail, value, total }) {
  const percent = Math.min(share(value, total), 100);
  return <div>
    <div className="flex justify-between items-baseline text-sm gap-3">
      <span className="text-stone-700">{label}{detail && <span className="text-xs text-stone-400 ml-2">{detail}</span>}</span>
      <b className="tabular-nums">{pct(percent)}</b>
    </div>
    <div className="h-2 mt-1.5 rounded-full bg-amber-100" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Number(percent.toFixed(1))}>
      <div className="h-full rounded-full" style={{ width: `${percent}%`, background: ACCENT }} />
    </div>
  </div>;
}

function Pipeline({ title, order, done, items }) {
  const rows = [...order.filter(status => items[status]), ...Object.keys(items).filter(status => !order.includes(status))].map(status => [status, items[status]]);
  const total = rows.reduce((sum, [, value]) => sum + value, 0);
  const colorFor = status => (status === done ? STATUS.good : status === 'CANCELLED' ? STATUS.critical : ['#78716c', '#a8a29e', '#d6d3d1'][order.indexOf(status) % 3] || STATUS.neutral);
  return <div>
    <div className="flex items-baseline justify-between mb-3">
      <h3 className="text-xs uppercase tracking-wider text-stone-500 font-semibold">{title}</h3>
      <span className="text-sm"><b>{number(total)}</b> <span className="text-stone-400 text-xs">created</span></span>
    </div>
    {total ? <>
      <div className="flex h-2 gap-[2px] mb-4" aria-hidden="true">
        {rows.map(([status, value]) => <div key={status} className="rounded-full" style={{ width: `${share(value, total)}%`, background: colorFor(status) }} title={`${labelize(status)}: ${number(value)}`} />)}
      </div>
      <ul className="space-y-2">
        {rows.map(([status, value]) => <li key={status} className="flex items-center gap-2.5 text-sm">
          <i className="w-2 h-2 rounded-full shrink-0" style={{ background: colorFor(status) }} aria-hidden="true" />
          <span className="flex-1 text-stone-700">{labelize(status)}</span>
          <span className="text-xs text-stone-400 tabular-nums">{pct(share(value, total))}</span>
          <b className="tabular-nums min-w-[40px] text-right">{number(value)}</b>
        </li>)}
      </ul>
    </> : <NoData text={`No ${title.toLowerCase()} created in this period.`} />}
  </div>;
}

const HealthRow = ({ icon, color, label, value, alert }) => <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${alert ? 'border-red-200 bg-red-50' : 'border-stone-200'}`}>
  {createElement(icon, { size: 18, style: { color }, 'aria-hidden': true })}
  <span className="flex-1 text-sm text-stone-700">{label}</span>
  <b className={`tabular-nums text-lg ${alert ? 'text-red-700' : ''}`}>{number(value)}</b>
</div>;

const deviceIcon = label => ({ mobile: Smartphone, tablet: Tablet, desktop: Monitor }[String(label).toLowerCase()] || Monitor);

// ── States ───────────────────────────────────────────────────────────────────
function LoadingSkeleton() {
  const block = 'bg-stone-200/70 rounded-2xl animate-pulse';
  return <div className="space-y-6 pb-10" aria-busy="true" aria-label="Loading analytics">
    <div className="space-y-2"><div className="h-3 w-40 bg-stone-200 rounded animate-pulse" /><div className="h-8 w-56 bg-stone-200 rounded animate-pulse" /></div>
    <div className="grid lg:grid-cols-12 gap-4"><div className={`lg:col-span-5 h-72 ${block}`} /><div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">{[0, 1, 2, 3].map(key => <div key={key} className={`h-32 ${block}`} />)}</div></div>
    <div className={`h-20 ${block}`} />
    <div className={`h-96 ${block}`} />
  </div>;
}

const EmptyState = ({ retry }) => <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
  <BarChart3 className="mx-auto text-stone-300" size={42} />
  <h1 className="font-serif text-2xl mt-4">Analytics unavailable</h1>
  <p className="text-sm text-stone-500 mt-1">We couldn&apos;t load the report. Check your connection and try again.</p>
  <button onClick={retry} className="mt-5 bg-stone-900 text-white px-4 py-2 rounded-lg">Try again</button>
</div>;
