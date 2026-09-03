import React from "react";

export function HospitalLogo({
  className = "size-10",
  showText = false,
  textColor = "text-foreground",
}: {
  className?: string;
  showText?: boolean;
  textColor?: string;
}) {
  return (
    <div className="flex items-center gap-3 select-none">
      {/* Authentic Hospital Medical Emblem */}
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <defs>
          {/* Outer Ring Gradient */}
          <linearGradient id="bv_outer_grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0d5c91" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>

          {/* Gold Laurel Accent Gradient */}
          <linearGradient id="bv_gold_grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Red Cross Gradient */}
          <linearGradient id="bv_red_grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        </defs>

        {/* Outer Circle Ring */}
        <circle cx="60" cy="60" r="56" fill="url(#bv_outer_grad)" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="60" cy="60" r="49" fill="#ffffff" stroke="#e0f2fe" strokeWidth="1" />

        {/* Text Curved Path */}
        <path
          id="textPathTop"
          d="M 22 60 A 38 38 0 0 1 98 60"
          fill="none"
        />
        <text fontSize="7.5" fontWeight="900" fill="#0d5c91" letterSpacing="0.8">
          <textPath href="#textPathTop" startOffset="50%" textAnchor="middle">
            BV ĐA KHOA TW CẦN THƠ
          </textPath>
        </text>

        {/* Red Medical Cross */}
        <rect x="52" y="32" width="16" height="56" rx="3" fill="url(#bv_red_grad)" />
        <rect x="32" y="52" width="56" height="16" rx="3" fill="url(#bv_red_grad)" />

        {/* Inner White Heart / Center Emblem */}
        <circle cx="60" cy="60" r="10" fill="#ffffff" stroke="url(#bv_gold_grad)" strokeWidth="1.5" />

        {/* Staff of Asclepius / Snake */}
        {/* Central Rod */}
        <line x1="60" y1="28" x2="60" y2="92" stroke="#d97706" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="60" cy="27" r="3.5" fill="#f59e0b" />

        {/* Snake Entwined */}
        <path
          d="M 52 40 C 68 44, 68 54, 52 58 C 68 62, 68 72, 52 76 C 68 80, 64 88, 60 90"
          fill="none"
          stroke="#fef08a"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 52 40 C 68 44, 68 54, 52 58 C 68 62, 68 72, 52 76 C 68 80, 64 88, 60 90"
          fill="none"
          stroke="#b45309"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Gold Star at Bottom */}
        <polygon
          points="60,99 62,104 67,104 63,107 65,112 60,109 55,112 57,107 53,104 58,104"
          fill="url(#bv_gold_grad)"
        />
      </svg>

      {/* Optional Title Label */}
      {showText && (
        <div className="leading-tight">
          <div className={`text-xs font-black uppercase tracking-tight ${textColor}`}>
            BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ
          </div>
          <div className="text-[10.5px] font-semibold text-primary">
            TRUNG TÂM ĐÀO TẠO & CHỈ ĐẠO TUYẾN
          </div>
          <div className="text-[9.5px] font-mono text-muted-foreground">
            Mã Cơ Sở Đào Tạo Liên Tục: C01.27
          </div>
        </div>
      )}
    </div>
  );
}

export default HospitalLogo;
