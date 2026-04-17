import { useState, useMemo } from 'react';
import { Product, ProductionRecord } from '../types';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameDay, 
  isSameWeek, 
  isSameMonth,
  subMonths,
  eachMonthOfInterval,
  subWeeks
} from 'date-fns';
import { 
  BarChart as RechartsBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend
} from 'recharts';
import { Calendar, Filter, FileText, Download, BarChart3 } from 'lucide-react';
import { cn, formatNumber } from '../lib/utils';

interface ReportsProps {
  products: Product[];
  records: ProductionRecord[];
}

type Period = 'daily' | 'weekly' | 'monthly' | 'custom';

export default function Reports({ products, records }: ReportsProps) {
  const [period, setPeriod] = useState<Period>('daily');
  const [selectedProductId, setSelectedProductId] = useState<string>('all');
  const [customRange, setCustomRange] = useState({
    start: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  const filteredRecords = useMemo(() => {
    let base = selectedProductId === 'all' 
      ? records 
      : records.filter(r => r.productId === selectedProductId);
    
    if (period === 'custom') {
      base = base.filter(r => r.date >= customRange.start && r.date <= customRange.end);
    }
    return base;
  }, [records, selectedProductId, period, customRange]);

  const chartData = useMemo(() => {
    const today = new Date();
    
    if (period === 'daily' || period === 'custom') {
      const start = period === 'daily' ? subMonths(today, 1) : new Date(customRange.start);
      const end = period === 'daily' ? today : new Date(customRange.end);
      
      const days = eachDayOfInterval({ start, end });
      return days.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayTotal = filteredRecords
          .filter(r => r.date === dayStr)
          .reduce((acc, r) => acc + r.quantity, 0);
        return {
          label: format(day, 'MMM dd'),
          value: dayTotal
        };
      });
    }

    if (period === 'weekly') {
      // Last 12 weeks
      const start = subWeeks(today, 12);
      const weeks = Array.from({ length: 13 }).map((_, i) => subWeeks(today, 12 - i));
      return weeks.map(w => {
        const weekStart = startOfWeek(w);
        const weekTotal = filteredRecords
          .filter(r => isSameWeek(new Date(r.date), w))
          .reduce((acc, r) => acc + r.quantity, 0);
        return {
          label: `W${format(w, 'I')}`,
          value: weekTotal
        };
      });
    }

    if (period === 'monthly') {
      const months = eachMonthOfInterval({
        start: subMonths(today, 11),
        end: today
      });
      return months.map(m => {
        const monthTotal = filteredRecords
          .filter(r => isSameMonth(new Date(r.date), m))
          .reduce((acc, r) => acc + r.quantity, 0);
        return {
          label: format(m, 'MMM yy'),
          value: monthTotal
        };
      });
    }

    return [];
  }, [period, filteredRecords]);

  const stats = useMemo(() => {
    const total = chartData.reduce((acc, d) => acc + d.value, 0);
    const avg = chartData.length ? total / chartData.length : 0;
    const max = Math.max(...chartData.map(d => d.value), 0);
    return { total, avg, max };
  }, [chartData]);

  const exportToCSV = () => {
    const headers = ['Timestamp', 'Inventory Unit', 'Output', 'Protocol Alignment', 'Registry Status'];
    const rows = filteredRecords.map(record => {
      const product = products.find(p => p.id === record.productId);
      const isWarning = record.reasonForLow || (product && record.quantity < product.targetDaily);
      return [
        format(new Date(record.date), 'dd MMM yyyy'),
        product?.name || 'UNKNOWN',
        record.quantity,
        record.reasonForLow || 'Nominal operations maintained.',
        isWarning ? 'Flagged' : 'Optimal'
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `factory_production_report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-16">
      <header className="flex justify-between items-end border-b-2 border-ink pb-6 mb-10">
        <div>
          <h1 className="font-serif text-5xl italic leading-none mb-2">Audit Registry</h1>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-muted">Comparative Production Metrics / Historical Archive</p>
        </div>
        
        <div className="flex flex-col items-end gap-4">
          <div className="flex items-center gap-10">
            <button 
              onClick={exportToCSV}
              className="flex items-center gap-2 border-2 border-ink px-4 py-2 font-sans font-bold text-[10px] uppercase tracking-widest hover:bg-ink hover:text-paper transition-all"
            >
              <Download size={14} />
              Export CSV
            </button>
            <div className="flex border-b border-line gap-6">
              {(['daily', 'weekly', 'monthly', 'custom'] as Period[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "py-2 font-sans font-bold text-[10px] uppercase tracking-widest transition-all",
                    period === p ? "text-accent border-b-2 border-accent" : "text-muted hover:text-ink"
                  )}
                >
                  {p} Index
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            {period === 'custom' && (
              <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex flex-col">
                  <span className="text-[8px] font-bold uppercase tracking-widest text-muted">Start</span>
                  <input 
                    type="date" 
                    value={customRange.start}
                    onChange={e => setCustomRange(prev => ({ ...prev, start: e.target.value }))}
                    className="bg-paper border-b border-line font-serif text-xs focus:outline-none"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-[8px] font-bold uppercase tracking-widest text-muted">End</span>
                  <input 
                    type="date" 
                    value={customRange.end}
                    onChange={e => setCustomRange(prev => ({ ...prev, end: e.target.value }))}
                    className="bg-paper border-b border-line font-serif text-xs focus:outline-none"
                  />
                </div>
              </div>
            )}
            
            <select 
              value={selectedProductId}
              onChange={e => setSelectedProductId(e.target.value)}
              className="bg-paper border-none italic font-serif text-sm focus:outline-none cursor-pointer underline"
            >
            <option value="all">Consolidated Stream</option>
            {products.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        </div>
      </header>

      {/* KPI Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-t border-l border-line">
        <KPICard label="Cumulative Output" value={formatNumber(stats.total)} sub="Total Observed Units" />
        <KPICard label="Operational Mean" value={formatNumber(Math.round(stats.avg))} sub={`Average per ${period.slice(0, -2)}`} />
        <KPICard label="Peak Threshold" value={formatNumber(stats.max)} sub="Maximum Recorded Volume" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
        <div className="space-y-6">
          <h3 className="col-header border-b border-line pb-2">Primary Volume Matrix</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={chartData}>
                <CartesianGrid strokeDasharray="0" vertical={false} stroke="#e2e1de" />
                <XAxis dataKey="label" axisLine={{ stroke: '#1a1a1a' }} tickLine={false} tick={{ fontSize: 10, fontFamily: 'serif', fill: '#1a1a1a' }} />
                <YAxis axisLine={{ stroke: '#1a1a1a' }} tickLine={false} tick={{ fontSize: 10, fontFamily: 'serif', fill: '#1a1a1a' }} />
                <Tooltip 
                  cursor={{ fill: '#d94e2805' }}
                  contentStyle={{ border: 'none', backgroundColor: '#1a1a1a', borderRadius: 0, fontSize: 10, color: '#f9f8f5' }} 
                />
                <Bar dataKey="value" fill="#d94e28" radius={0} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="col-header border-b border-line pb-2">Density Projection</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1a1a1a" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#1a1a1a" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="0" vertical={false} stroke="#e2e1de" />
                <XAxis dataKey="label" axisLine={{ stroke: '#1a1a1a' }} tickLine={false} tick={{ fontSize: 10, fontFamily: 'serif', fill: '#1a1a1a' }} />
                <YAxis axisLine={{ stroke: '#1a1a1a' }} tickLine={false} tick={{ fontSize: 10, fontFamily: 'serif', fill: '#1a1a1a' }} />
                <Tooltip 
                  contentStyle={{ border: 'none', backgroundColor: '#1a1a1a', borderRadius: 0, fontSize: 10, color: '#f9f8f5' }}
                />
                <Area type="monotone" dataKey="value" stroke="#1a1a1a" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Raw Data Table */}
      <div className="space-y-8">
        <h3 className="col-header border-b border-line pb-2 mb-6">Detailed Operational Event Logs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border-b border-line">
            <thead>
              <tr className="bg-ink text-paper text-[10px] font-bold uppercase tracking-[0.2em] border-b border-ink">
                <th className="py-4 px-6 border-r border-paper/10 italic">Timestamp</th>
                <th className="py-4 px-6 border-r border-paper/10 italic">Inventory Unit</th>
                <th className="py-4 px-6 border-r border-paper/10 italic">Output</th>
                <th className="py-4 px-6 border-r border-paper/10 italic">Protocol Alignment</th>
                <th className="py-4 px-6 text-right italic">Registry Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.slice(0, 20).map(record => {
                const product = products.find(p => p.id === record.productId);
                const isWarning = record.reasonForLow || (product && record.quantity < product.targetDaily);
                return (
                  <tr key={record.id} className="data-row hover:bg-white border-b border-line">
                    <td className="py-6 px-6 font-serif italic text-muted text-sm">{format(new Date(record.date), 'dd MMM yyyy')}</td>
                    <td className="py-6 px-6 font-serif text-lg font-bold">{product?.name || 'UNKNOWN'}</td>
                    <td className="py-6 px-6 font-serif text-2xl leading-none">{formatNumber(record.quantity)}</td>
                    <td className="py-6 px-6 font-sans text-[11px] leading-relaxed max-w-sm text-muted">
                      {record.reasonForLow || 'Nominal operations maintained. Protocol within standard deviation.'}
                    </td>
                    <td className="py-6 px-6 text-right">
                      <span className={cn(
                        "text-[9px] font-bold uppercase tracking-widest px-3 py-1",
                        isWarning ? "text-accent bg-accent/5 border border-accent/20" : "text-ink bg-ink/5 border border-ink/20"
                      )}>
                        {isWarning ? 'Flagged' : 'Optimal'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredRecords.length === 0 && (
            <div className="text-center py-32 bg-white border border-line flex flex-col items-center gap-6">
              <FileText size={48} strokeWidth={0.5} className="text-muted" />
              <p className="text-[10px] uppercase font-bold tracking-[0.3em] text-muted">Void - No Stream Data Available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KPICard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="border-r border-b border-line p-10 bg-white hover:bg-paper transition-all flex flex-col justify-between group">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted block mb-4 italic leading-none">{label}</span>
        <div className="big-number mb-2">{value}</div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-accent group-hover:text-ink">{sub}</p>
      </div>
    </div>
  );
}
