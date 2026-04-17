import { useMemo, type ReactNode } from 'react';
import { Product, ProductionRecord } from '../types';
import { format, subDays, startOfDay, isSameDay } from 'date-fns';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Activity,
  AlertCircle
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { cn, formatNumber } from '../lib/utils';

interface DashboardProps {
  products: Product[];
  records: ProductionRecord[];
}

export default function Dashboard({ products, records }: DashboardProps) {
  const stats = useMemo(() => {
    const today = startOfDay(new Date());
    const yesterday = subDays(today, 1);

    const todayRecords = records.filter(r => isSameDay(new Date(r.date), today));
    const yesterdayRecords = records.filter(r => isSameDay(new Date(r.date), yesterday));

    const todayTotal = todayRecords.reduce((acc, r) => acc + r.quantity, 0);
    const yesterdayTotal = yesterdayRecords.reduce((acc, r) => acc + r.quantity, 0);

    const diff = todayTotal - yesterdayTotal;
    const percentChange = yesterdayTotal ? (diff / yesterdayTotal) * 100 : 0;

    const totalTarget = products.reduce((acc, p) => acc + p.targetDaily, 0);
    const todayEfficiency = totalTarget ? (todayTotal / totalTarget) * 100 : 0;

    return {
      todayTotal,
      yesterdayTotal,
      diff,
      percentChange,
      totalTarget,
      todayEfficiency,
      todayRecordsCount: todayRecords.length
    };
  }, [products, records]);

  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(new Date(), 6 - i);
      const dayStr = format(d, 'yyyy-MM-dd');
      const dayTotal = records
        .filter(r => r.date === dayStr)
        .reduce((acc, r) => acc + r.quantity, 0);
      return {
        name: format(d, 'MMM dd'),
        total: dayTotal,
      };
    });
    return last7Days;
  }, [records]);

  return (
    <div className="space-y-12">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 border-line border-t border-l">
        <StatCard 
          icon={<Activity size={18} />} 
          label="Current Output" 
          value={formatNumber(stats.todayTotal)} 
          subValue={`${stats.percentChange >= 0 ? '↑' : '↓'} ${Math.abs(stats.percentChange).toFixed(1)}% vs Yesterday`}
          trend={stats.percentChange >= 0 ? 'up' : 'down'}
        />
        <StatCard 
          icon={<Target size={18} />} 
          label="Daily Goal" 
          value={formatNumber(stats.totalTarget)} 
          subValue="System Target"
        />
        <StatCard 
          icon={<TrendingUp size={18} />} 
          label="Efficiency Rating" 
          value={`${stats.todayEfficiency.toFixed(0)}%`} 
          subValue={`${stats.todayRecordsCount} Units Tracked`}
        />
        <StatCard 
          icon={<AlertCircle size={18} />} 
          label="Incidents" 
          value={records.filter(r => r.reasonForLow && isSameDay(new Date(r.date), new Date())).length.toString()} 
          subValue="Low Efficiency Flags"
          warning={records.filter(r => r.reasonForLow && isSameDay(new Date(r.date), new Date())).length > 0}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <h3 className="col-header border-b border-line pb-2 mb-6">Volume Distribution / 7 Day View</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="0" stroke="#e2e1de" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={{ stroke: '#1a1a1a', strokeWidth: 1 }} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontFamily: 'serif', fill: '#1a1a1a' }} 
                />
                <YAxis 
                  axisLine={{ stroke: '#1a1a1a', strokeWidth: 1 }} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontFamily: 'serif', fill: '#1a1a1a' }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1a1a1a', 
                    border: 'none', 
                    borderRadius: 0,
                    fontSize: 10,
                    color: '#f9f8f5'
                  }}
                  itemStyle={{ color: '#f9f8f5' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#d94e28" 
                  strokeWidth={3} 
                  dot={{ r: 0 }} 
                  activeDot={{ r: 6, fill: '#d94e28' }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="col-header border-b border-line pb-2 mb-6">Product Lead List</h3>
          <div className="space-y-6">
            {products.slice(0, 5).map(product => {
              const todayRec = records.find(r => r.productId === product.id && isSameDay(new Date(r.date), new Date()));
              const progress = Math.min((todayRec?.quantity || 0) / product.targetDaily * 100, 100);
              return (
                <div key={product.id} className="group cursor-default">
                  <div className="flex justify-between items-end mb-1">
                    <span className="font-serif text-lg italic">{product.name}</span>
                    <span className="text-[10px] font-bold text-muted uppercase">{formatNumber(todayRec?.quantity || 0)} Units</span>
                  </div>
                  <div className="h-0.5 bg-line w-full">
                    <div 
                      className="h-full bg-ink transition-all duration-700" 
                      style={{ width: `${progress}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="editorial-card bg-ink text-paper border-none mt-10">
            <h3 className="text-[10px] uppercase font-bold tracking-widest text-paper/60 mb-4">Active Session</h3>
            <div className="text-xs space-y-2 opacity-80 leading-relaxed">
              <p>START: 06:12 AM</p>
              <p>STATUS: OPTIMAL</p>
              <p className="text-accent font-bold">MODE: MANUAL OVERRIDE</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, subValue, trend, warning }: { 
  icon: ReactNode; 
  label: string; 
  value: string; 
  subValue: string;
  trend?: 'up' | 'down';
  warning?: boolean;
}) {
  return (
    <div className={cn(
      "border-r border-b border-line p-8 flex flex-col justify-between hover:bg-white transition-colors group", 
      warning && "bg-accent/5"
    )}>
      <div>
        <span className="label text-[10px] font-bold uppercase tracking-widest text-muted block mb-4 italic">{label}</span>
        <div className="big-number mb-2">{value}</div>
        <div className={cn(
          "text-[11px] font-bold uppercase tracking-tight",
          trend === 'down' ? "text-accent" : trend === 'up' ? "text-ink" : "text-muted"
        )}>
          {subValue}
        </div>
      </div>
    </div>
  );
}
