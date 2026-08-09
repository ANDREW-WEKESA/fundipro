import { useState, useEffect } from 'react';
import { CheckCircle2, Crown, Zap, Lock, Phone, CreditCard, AlertTriangle, RefreshCw } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    color: 'border-gray-200',
    badge: 'bg-gray-100 text-gray-600',
    icon: Zap,
    features: [
      '3 jobs per month',
      'Cost calculator',
      'Basic storefront',
      'Client manager',
    ],
    limits: [
      'No business statement',
      'No expense reports',
      'No PDF exports',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 500,
    color: 'border-[#0d7c6e]',
    badge: 'bg-teal-100 text-teal-700',
    icon: Crown,
    popular: true,
    features: [
      'Unlimited jobs',
      '20-day business statement PDF',
      'Full expense tracking',
      'Reports & charts',
      'Services price list',
      'Product storefront',
      'Order management',
      'Priority support',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    price: 1000,
    color: 'border-amber-400',
    badge: 'bg-amber-100 text-amber-700',
    icon: Crown,
    features: [
      'Everything in Pro',
      'Custom storefront domain',
      'SMS notifications',
      'WhatsApp order alerts',
      'Loan readiness report',
      'Multi-user access',
      'Dedicated support',
    ],
  },
];

export default function Billing() {
  const [biz,      setBiz]      = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [paying,   setPaying]   = useState(false);
  const [phone,    setPhone]    = useState('');
  const [selected, setSelected] = useState('pro');
  const [msg,      setMsg]      = useState('');
  const [success,  setSuccess]  = useState(false);
  const token = localStorage.getItem('token');

  useEffect(()=>{
    fetch(`${API}/fundi/settings`, { headers:{ Authorization:`Bearer ${token}` } })
      .then(r=>r.json())
      .then(d=>{
        setBiz(d.business);
        setPhone(d.settings?.whatsapp_number || d.user?.phone || '');
      })
      .catch(console.error)
      .finally(()=>setLoading(false));
  }, []);

  async function pay() {
    if (!phone || phone.length < 9) { setMsg('Enter a valid M-Pesa phone number'); return; }
    setPaying(true); setMsg('');
    try {
      const plan = PLANS.find(p=>p.id===selected);
      const res  = await fetch(`${API}/fundi/pay`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ phone, plan: selected, amount: plan.price }),
      });
      const d = await res.json();
      if (d.success) {
        setSuccess(true);
        setMsg(`✓ M-Pesa prompt sent to ${phone}. Enter your PIN to complete.`);
      } else {
        setMsg(d.error || 'Payment failed. Try again.');
      }
    } catch {
      setMsg('Network error. Try again.');
    } finally { setPaying(false); }
  }

  if (loading) return <div className="py-16 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>;

  const currentPlan = biz?.plan || 'free';
  const jobsUsed    = biz?.plan_jobs_used || 0;
  const isProOrAbove = currentPlan === 'pro' || currentPlan === 'business';

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-lg font-bold text-gray-900">Billing & Plan</h2>
        <p className="text-sm text-gray-400 mt-0.5">Manage your FundiPro subscription</p>
      </div>

      {/* Current plan status */}
      <div className={`rounded-2xl border-2 p-5 ${currentPlan==='free'?'border-gray-200 bg-gray-50':'border-[#0d7c6e] bg-teal-50'}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-1">Current Plan</p>
            <p className="text-2xl font-black text-gray-900 capitalize">{currentPlan}</p>
            {currentPlan==='free' && (
              <div className="mt-2">
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div className="bg-[#0d7c6e] h-2 rounded-full transition-all" style={{width:`${Math.min((jobsUsed/3)*100,100)}%`}}/>
                  </div>
                  <span className="text-xs font-bold text-gray-600">{jobsUsed}/3 jobs</span>
                </div>
                <p className="text-xs text-gray-500">Jobs used this month. Upgrade for unlimited.</p>
              </div>
            )}
            {isProOrAbove && (
              <p className="text-sm text-teal-700 font-semibold mt-1 flex items-center gap-1.5">
                <CheckCircle2 size={15}/> Active — unlimited jobs
              </p>
            )}
          </div>
          <div className={`px-3 py-1.5 rounded-full text-xs font-black ${PLANS.find(p=>p.id===currentPlan)?.badge||'bg-gray-100 text-gray-600'}`}>
            {currentPlan.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Plan cards */}
      <div className="space-y-3">
        {PLANS.filter(p=>p.id!=='free').map(plan=>{
          const Icon = plan.icon;
          const isActive = currentPlan === plan.id;
          const isSelected = selected === plan.id;
          return (
            <button key={plan.id} onClick={()=>setSelected(plan.id)}
              className={`w-full text-left rounded-2xl border-2 p-5 transition ${isSelected?plan.color+' shadow-sm':'border-gray-200 hover:border-gray-300'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSelected?'bg-[#0d7c6e]':'bg-gray-100'}`}>
                    <Icon size={18} className={isSelected?'text-white':'text-gray-400'}/>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-black text-gray-900">{plan.name}</p>
                      {plan.popular && <span className="text-[10px] font-black bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">POPULAR</span>}
                      {isActive && <span className="text-[10px] font-black bg-green-100 text-green-700 px-2 py-0.5 rounded-full">ACTIVE</span>}
                    </div>
                    <p className="text-[#0d7c6e] font-black text-lg">KES {plan.price}<span className="text-gray-400 text-xs font-normal">/month</span></p>
                  </div>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${isSelected?'border-[#0d7c6e] bg-[#0d7c6e]':'border-gray-300'}`}>
                  {isSelected && <div className="w-2 h-2 rounded-full bg-white"/>}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {plan.features.map(f=>(
                  <div key={f} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <CheckCircle2 size={12} className="text-[#0d7c6e] shrink-0"/>
                    {f}
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Payment */}
      {selected !== currentPlan && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-bold text-gray-900 flex items-center gap-2"><CreditCard size={16} className="text-[#0d7c6e]"/>Pay with M-Pesa</h3>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">M-Pesa Phone Number</label>
            <div className="flex gap-2">
              <span className="flex items-center px-3 bg-gray-50 border border-gray-300 border-r-0 rounded-l-xl text-sm text-gray-500"><Phone size={14}/></span>
              <input value={phone} onChange={e=>setPhone(e.target.value)}
                className="flex-1 px-3 py-3 border border-gray-300 rounded-r-xl text-sm focus:outline-none focus:border-[#0d7c6e]"
                placeholder="0712 345 678"/>
            </div>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
            <div className="flex justify-between"><span className="text-gray-500">Plan</span><b className="capitalize">{PLANS.find(p=>p.id===selected)?.name}</b></div>
            <div className="flex justify-between"><span className="text-gray-500">Amount</span><b className="text-[#0d7c6e]">KES {PLANS.find(p=>p.id===selected)?.price}/month</b></div>
          </div>

          {msg && (
            <div className={`px-4 py-3 rounded-xl text-sm font-medium flex items-start gap-2 ${msg.startsWith('✓')?'bg-green-50 text-green-700 border border-green-200':'bg-red-50 text-red-600 border border-red-200'}`}>
              {msg.startsWith('✓')?<CheckCircle2 size={15} className="shrink-0 mt-0.5"/>:<AlertTriangle size={15} className="shrink-0 mt-0.5"/>}
              {msg}
            </div>
          )}

          <button onClick={pay} disabled={paying}
            className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] disabled:opacity-50 flex items-center justify-center gap-2">
            {paying ? <><RefreshCw size={18} className="animate-spin"/>Sending M-Pesa prompt…</> : <>Pay KES {PLANS.find(p=>p.id===selected)?.price} via M-Pesa</>}
          </button>
          <p className="text-xs text-gray-400 text-center">You will receive an M-Pesa prompt on your phone. Enter your PIN to confirm.</p>
        </div>
      )}

      {/* Already on this plan */}
      {selected === currentPlan && currentPlan !== 'free' && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle2 size={20} className="text-green-600 shrink-0"/>
          <p className="text-sm text-green-700 font-semibold">You are on the {currentPlan} plan. All features active.</p>
        </div>
      )}
    </div>
  );
}
