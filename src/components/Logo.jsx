export default function Logo({ size = 36, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Wrench body */}
      <path d="M8 36 L26 18 C24 12 28 6 34 6 C36 6 38 7 39 8 L34 13 L35 15 L37 16 L42 11 C43 12 44 14 44 16 C44 22 38 26 32 24 L14 42 C12 44 9 44 8 42 C6 40 6 37 8 36 Z" fill="#0d7c6e"/>
      {/* Gold bolt head */}
      <circle cx="11" cy="39" r="3" fill="#c9a84c"/>
      {/* P letter on tool */}
      <text x="22" y="16" fontFamily="Arial Black,Arial" fontWeight="900" fontSize="11" fill="white" letterSpacing="-0.5">FP</text>
    </svg>
  );
}

export function LogoFull({ className = '', light = false }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Logo size={38} />
      <div className="leading-none">
        <div className="flex items-baseline gap-0">
          <span className={`text-2xl font-black tracking-tight ${light ? 'text-white' : 'text-[#0d7c6e]'}`}>Fundi</span>
          <span className="text-2xl font-black tracking-tight text-[#c9a84c]">Pro</span>
        </div>
        <p className={`text-[9px] font-bold uppercase tracking-widest ${light ? 'text-white/60' : 'text-gray-400'}`}>Business Platform</p>
      </div>
    </div>
  );
}
