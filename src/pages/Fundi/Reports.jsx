import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Briefcase, Download } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function Reports() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [year,    setYear]    = useState(new Date().getFullYear());
  const token = localStorage.getItem('token');

  useEffect(()=>{
    setLoading(true);
    fetch(`${API}/fundi/reports?year=${year}`, { headers:{ Authorization:`Bearer ${token}` } })
      .then(r=>r.json()).then(setData).catch(console.error).finally(()=>setLoading(false));
  }, [year]);

  if (loading) return <div className="py-16 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>;
  if (!data) return <p className="text-gray-400 text-center py-16">No data</p>;

  // Build full 12-month chart data
  const chartData = MONTHS.map((name, i) => {
    const m = String(i+1).padStart(2,'0');
    const s = data.monthly?.find(r=>r.month===m);
    const e = data.expenses?.find(r=>r.month===m);
    return { name, sales: s?.sales||0, expenses: e?.total||0, profit: (s?.net||0)-(e?.total||0) };
  });

  const t = data.totals || {};
  const profit = (t.total_sales||0) - (data.totalExpenses||0);
  const margin = t.total_sales > 0 ? ((profit/t.total_sales)*100).toFixed(1) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Reports</h2>
        <div className="flex items-center gap-2">
          <select value={year} onChange={e=>setYear(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e] bg-white">
            {[2024,2025,2026,2027].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#0d7c6e] rounded-xl p-4"><p className="text-xs text-teal-100 font-semibold uppercase">Total Sales</p><p className="text-xl font-bold text-white mt-1">KES {Number(t.total_sales||0).toLocaleString()}</p></div>
        <div className="bg-white border border-gray-200 rounded-xl p-4"><p className="text-xs text-gray-400 font-semibold uppercase">Expenses</p><p className="text-xl font-bold text-red-500 mt-1">KES {Number(data.totalExpenses||0).toLocaleString()}</p></div>
        <div className={`${profit>=0?'bg-green-50 border-green-200':'bg-red-50 border-red-200'} border rounded-xl p-4`}>
          <p className="text-xs text-gray-400 font-semibold uppercase">Net Profit</p>
          <p className={`text-xl font-bold mt-1 ${profit>=0?'text-green-600':'text-red-500'}`}>KES {profit.toLocaleString()}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4"><p className="text-xs text-amber-500 font-semibold uppercase">Margin</p><p className="text-xl font-bold text-amber-700 mt-1">{margin}%</p></div>
      </div>

      {/* Sales chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><TrendingUp size={16} className="text-[#0d7c6e]"/>Monthly Sales vs Expenses ({year})</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top:0, right:0, left:-20, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="name" tick={{ fontSize:11 }}/>
            <YAxis tick={{ fontSize:11 }}/>
            <Tooltip formatter={v=>`KES ${Number(v).toLocaleString()}`}/>
            <Bar dataKey="sales" fill="#0d7c6e" radius={[4,4,0,0]} name="Sales"/>
            <Bar dataKey="expenses" fill="#f87171" radius={[4,4,0,0]} name="Expenses"/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Profit line */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><DollarSign size={16} className="text-[#c9a84c]"/>Monthly Profit</h3>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={chartData} margin={{ top:0, right:0, left:-20, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="name" tick={{ fontSize:11 }}/>
            <YAxis tick={{ fontSize:11 }}/>
            <Tooltip formatter={v=>`KES ${Number(v).toLocaleString()}`}/>
            <Line type="monotone" dataKey="profit" stroke="#c9a84c" strokeWidth={2} dot={{ r:3 }} name="Profit"/>
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Jobs summary */}
      {data.jobs?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><Briefcase size={16} className="text-gray-500"/>Jobs Summary</h3>
          <div className="space-y-2">
            {data.jobs.map(j=>(
              <div key={j.status} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <span className="text-sm capitalize text-gray-600">{j.status?.replace('_',' ')}</span>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-gray-900">{j.count} jobs</span>
                  <span className="text-sm text-[#0d7c6e] font-bold">KES {Number(j.total||0).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Commission notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <DollarSign size={16} className="text-amber-600 shrink-0 mt-0.5"/>
        <div>
          <p className="text-sm font-semibold text-amber-800">Commission to FundiPro</p>
          <p className="text-xs text-amber-600 mt-0.5">2.5% of total sales = <b>KES {(Number(t.total_sales||0)*0.025).toLocaleString()}</b></p>
        </div>
      </div>
    </div>
  );
}
