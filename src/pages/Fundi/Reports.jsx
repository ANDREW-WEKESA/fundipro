import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, DollarSign, Briefcase, Download, FileText, Lock } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/* ── Business Statement Generator ── */
function generateStatement(data, business) {
  const t       = data.totals || {};
  const profit  = (t.total_sales||0) - (data.totalExpenses||0);
  const margin  = t.total_sales > 0 ? ((profit/t.total_sales)*100).toFixed(1) : 0;
  const today   = new Date();
  const endDate = today.toLocaleDateString('en-KE',{day:'numeric',month:'long',year:'numeric'});
  const startD  = new Date(today); startD.setDate(startD.getDate()-20);
  const startDate = startD.toLocaleDateString('en-KE',{day:'numeric',month:'long',year:'numeric'});

  const monthlyRows = (data.monthly||[]).map(m=>{
    const exp = (data.expenses||[]).find(e=>e.month===m.month);
    const mProfit = (m.net||0) - (exp?.total||0);
    return `
      <tr>
        <td>${MONTHS[parseInt(m.month)-1]} ${data.year}</td>
        <td>KES ${Number(m.sales||0).toLocaleString()}</td>
        <td>KES ${Number(exp?.total||0).toLocaleString()}</td>
        <td style="color:${mProfit>=0?'#16a34a':'#dc2626'}">KES ${mProfit.toLocaleString()}</td>
      </tr>`;
  }).join('');

  const jobRows = (data.jobs||[]).map(j=>`
      <tr>
        <td style="text-transform:capitalize">${(j.status||'').replace('_',' ')}</td>
        <td>${j.count}</td>
        <td>KES ${Number(j.total||0).toLocaleString()}</td>
      </tr>`).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>Business Statement — ${business?.business_name}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',Arial,sans-serif;background:#f9f9f9;color:#111;padding:40px}
  .page{max-width:800px;margin:0 auto;background:white;padding:48px;border-radius:12px;box-shadow:0 2px 24px rgba(0,0,0,.08)}
  .header{border-bottom:3px solid #0d7c6e;padding-bottom:24px;margin-bottom:32px}
  .logo{font-size:26px;font-weight:900;color:#0d7c6e}
  .logo span{color:#c9a84c}
  h1{font-size:22px;font-weight:800;margin-top:8px;color:#111}
  .meta{font-size:13px;color:#666;margin-top:4px}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:32px}
  .kpi{background:#f4f9f8;border:1px solid #d1e8e4;border-radius:10px;padding:16px;text-align:center}
  .kpi-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#666;margin-bottom:6px}
  .kpi-value{font-size:20px;font-weight:900;color:#0d7c6e}
  .kpi-value.red{color:#dc2626}
  .kpi-value.green{color:#16a34a}
  h2{font-size:15px;font-weight:800;color:#0d7c6e;border-left:4px solid #0d7c6e;padding-left:10px;margin:24px 0 14px}
  table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:24px}
  th{background:#f4f9f8;text-align:left;padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#666;border-bottom:2px solid #d1e8e4}
  td{padding:10px 12px;border-bottom:1px solid #f0f0f0;color:#333}
  tr:last-child td{border-bottom:none}
  .footer{margin-top:40px;padding-top:20px;border-top:1px solid #eee;display:flex;justify-content:space-between;align-items:center}
  .footer-left{font-size:12px;color:#999}
  .stamp{background:#0d7c6e;color:white;font-size:11px;font-weight:800;padding:6px 16px;border-radius:20px}
  .disclaimer{font-size:11px;color:#aaa;margin-top:16px;line-height:1.6}
  @media print{body{background:white;padding:0}.page{box-shadow:none;padding:32px}}
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="logo">Fundi<span>Pro</span></div>
    <h1>${business?.business_name || 'Business'} — 20-Day Statement</h1>
    <p class="meta">Period: ${startDate} to ${endDate} &nbsp;·&nbsp; ${business?.category?.charAt(0).toUpperCase()+business?.category?.slice(1)||'Trade'} &nbsp;·&nbsp; ${business?.location||'Kenya'}</p>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Total Revenue</div><div class="kpi-value">KES ${Number(t.total_sales||0).toLocaleString()}</div></div>
    <div class="kpi"><div class="kpi-label">Total Expenses</div><div class="kpi-value red">KES ${Number(data.totalExpenses||0).toLocaleString()}</div></div>
    <div class="kpi"><div class="kpi-label">Net Profit</div><div class="kpi-value ${profit>=0?'green':'red'}">KES ${profit.toLocaleString()}</div></div>
    <div class="kpi"><div class="kpi-label">Profit Margin</div><div class="kpi-value">${margin}%</div></div>
  </div>

  ${monthlyRows ? `
  <h2>Monthly Breakdown</h2>
  <table>
    <thead><tr><th>Month</th><th>Revenue</th><th>Expenses</th><th>Profit</th></tr></thead>
    <tbody>${monthlyRows}</tbody>
  </table>` : ''}

  ${jobRows ? `
  <h2>Jobs Summary</h2>
  <table>
    <thead><tr><th>Status</th><th>Count</th><th>Value</th></tr></thead>
    <tbody>${jobRows}</tbody>
  </table>` : ''}

  <div class="footer">
    <div class="footer-left">
      <div><b>FundiPro Business Platform</b></div>
      <div>andrewwekesa675@gmail.com &nbsp;·&nbsp; fundipro.andrewwekesa675.workers.dev</div>
      <div style="margin-top:4px">Generated ${new Date().toLocaleString('en-KE')}</div>
    </div>
    <div class="stamp">OFFICIAL RECORD</div>
  </div>
  <p class="disclaimer">This statement was auto-generated from data recorded in FundiPro. It reflects business activity as entered by the fundi. FundiPro does not independently verify the accuracy of recorded data. This document may be used for internal planning, loan applications, or financial review.</p>
</div>
</body>
</html>`;
}

export default function Reports() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [year,    setYear]    = useState(new Date().getFullYear());
  const [biz,     setBiz]     = useState(null);
  const [plan,    setPlan]    = useState('free');
  const token = localStorage.getItem('token');

  useEffect(()=>{
    setLoading(true);
    Promise.all([
      fetch(`${API}/fundi/reports?year=${year}`, { headers:{ Authorization:`Bearer ${token}` } }).then(r=>r.json()),
      fetch(`${API}/fundi/settings`, { headers:{ Authorization:`Bearer ${token}` } }).then(r=>r.json()),
    ]).then(([rep, settings])=>{
      setData(rep);
      setBiz(settings.business);
      setPlan(settings.business?.plan || 'free');
    }).catch(console.error).finally(()=>setLoading(false));
  }, [year]);

  function downloadStatement() {
    const html = generateStatement(data, biz);
    const blob = new Blob([html], { type:'text/html' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `FundiPro_Statement_${biz?.business_name?.replace(/\s+/g,'_')}_${new Date().toISOString().slice(0,10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (loading) return <div className="py-16 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>;
  if (!data) return <p className="text-gray-400 text-center py-16">No data</p>;

  const chartData = MONTHS.map((name, i) => {
    const m = String(i+1).padStart(2,'0');
    const s = data.monthly?.find(r=>r.month===m);
    const e = data.expenses?.find(r=>r.month===m);
    return { name, sales: s?.sales||0, expenses: e?.total||0, profit: (s?.net||0)-(e?.total||0) };
  });

  const t      = data.totals || {};
  const profit = (t.total_sales||0) - (data.totalExpenses||0);
  const margin = t.total_sales > 0 ? ((profit/t.total_sales)*100).toFixed(1) : 0;
  const isPro  = plan === 'pro' || plan === 'business';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Reports</h2>
        <select value={year} onChange={e=>setYear(Number(e.target.value))}
          className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e] bg-white">
          {[2024,2025,2026,2027].map(y=><option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* Business Statement Banner */}
      <div className={`rounded-2xl p-5 flex items-start gap-4 ${isPro?'bg-[#0d7c6e]':'bg-gray-800'}`}>
        <FileText size={28} className="text-white shrink-0 mt-0.5"/>
        <div className="flex-1">
          <p className="font-black text-white text-base">20-Day Business Statement</p>
          <p className="text-sm mt-0.5 text-white/70">
            {isPro ? 'Your official business record — use it for loan applications, bank visits, or planning.' : 'Upgrade to Pro to download your official business statement.'}
          </p>
        </div>
        {isPro ? (
          <button onClick={downloadStatement}
            className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-white text-[#0d7c6e] font-black rounded-xl hover:bg-teal-50 transition text-sm">
            <Download size={16}/> Download
          </button>
        ) : (
          <div className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-white/20 text-white/60 rounded-xl text-sm font-bold cursor-not-allowed">
            <Lock size={14}/> Pro Only
          </div>
        )}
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

      {/* Charts */}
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
    </div>
  );
}


