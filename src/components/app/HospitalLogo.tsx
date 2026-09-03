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
    <div className="flex items-center gap-3 select-none shrink-0">
      {/* Authentic Hospital Medical Emblem — BV Đa Khoa Trung Ương Cần Thơ */}
      <svg
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <defs>
          {/* Outer Ring Navy Gradient */}
          <linearGradient id="bv_navy_grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0a4674" />
            <stop offset="50%" stopColor="#0d5c91" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>

          {/* Golden Yellow Accents */}
          <linearGradient id="bv_gold_accent" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>

          {/* Red Cross Gradient */}
          <linearGradient id="bv_red_cross" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>

          {/* Drop shadow for inner elements */}
          <filter id="bv_shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="1" stdDeviation="1" floodOpacity="0.3" />
          </filter>
        </defs>

        {/* 1. Vòng Tròn Ngoài Cùng — Navy Blue */}
        <circle cx="70" cy="70" r="66" fill="url(#bv_navy_grad)" stroke="#ffffff" strokeWidth="2.5" />
        
        {/* Vòng viền chỉ vàng kim loại */}
        <circle cx="70" cy="70" r="62.5" fill="none" stroke="url(#bv_gold_accent)" strokeWidth="1.2" />

        {/* 2. Dải Nền Trắng Cho Vòng Chữ */}
        <circle cx="70" cy="70" r="56" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />

        {/* 3. Chữ Uốn Cong Vòng Trên: BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ */}
        <path
          id="hospitalTextPathTop"
          d="M 23 70 A 47 47 0 0 1 117 70"
          fill="none"
        />
        <text fontSize="8.2" fontWeight="900" fill="#0a4674" letterSpacing="0.6">
          <textPath href="#hospitalTextPathTop" startOffset="50%" textAnchor="middle">
            BV ĐA KHOA TRUNG ƯƠNG CẦN THƠ
          </textPath>
        </text>

        {/* Chữ Uốn Cong Vòng Dưới: CAN THO CENTRAL GENERAL HOSPITAL */}
        <path
          id="hospitalTextPathBottom"
          d="M 117 70 A 47 47 0 0 1 23 70"
          fill="none"
        />
        <text fontSize="5.6" fontWeight="800" fill="#0284c7" letterSpacing="0.8">
          <textPath href="#hospitalTextPathBottom" startOffset="50%" textAnchor="middle">
            MINISTRY OF HEALTH • VIETNAM
          </textPath>
        </text>

        {/* 4. Vòng Tròn Trung Tâm Nền Xanh Trời */}
        <circle cx="70" cy="70" r="38" fill="#f0f9ff" stroke="url(#bv_navy_grad)" strokeWidth="1.8" />

        {/* 5. Chữ Thập Đỏ Y Tế Nổi Bật (Red Cross) */}
        <g filter="url(#bv_shadow)">
          <rect x="62" y="39" width="16" height="62" rx="3.5" fill="url(#bv_red_cross)" stroke="#ffffff" strokeWidth="1" />
          <rect x="39" y="62" width="62" height="16" rx="3.5" fill="url(#bv_red_cross)" stroke="#ffffff" strokeWidth="1" />
        </g>

        {/* 6. Biểu Tượng Cây Gậy Asklepios & Con Rắn Y Học (Staff of Asclepius) */}
        {/* Cây gậy y học mạ vàng ở giữa */}
        <line x1="70" y1="36" x2="70" y2="104" stroke="#d97706" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="70" y1="36" x2="70" y2="104" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
        
        {/* Đỉnh gậy tròn vàng */}
        <circle cx="70" cy="35" r="4.5" fill="url(#bv_gold_accent)" stroke="#92400e" strokeWidth="1" />

        {/* Thân rắn quấn quanh gậy 3 vòng (Vàng viền nâu sắc nét) */}
        <path
          d="M 60 50 C 80 54, 80 64, 60 68 C 80 72, 80 82, 60 86 C 80 90, 76 98, 70 102"
          fill="none"
          stroke="#78350f"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 60 50 C 80 54, 80 64, 60 68 C 80 72, 80 82, 60 86 C 80 90, 76 98, 70 102"
          fill="none"
          stroke="url(#bv_gold_accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Đầu rắn hướng lên đĩa y tế / đỉnh gậy */}
        <path
          d="M 60 50 C 60 45, 68 44, 70 42"
          fill="none"
          stroke="#78350f"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 60 50 C 60 45, 68 44, 70 42"
          fill="none"
          stroke="url(#bv_gold_accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* 2 Ngôi Sao Vàng Đôi Bên */}
        <polygon points="28,70 30,73 34,73 31,75 32,79 28,77 24,79 25,75 22,73 26,73" fill="url(#bv_gold_accent)" />
        <polygon points="112,70 114,73 118,73 115,75 116,79 112,77 108,79 109,75 106,73 110,73" fill="url(#bv_gold_accent)" />
      </svg>

      {/* Optional Title Label */}
      {showText && (
        <div className="leading-tight">
          <div className={`text-xs font-black uppercase tracking-tight ${textColor}`}>
            BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ
          </div>
          <div className="text-[10.5px] font-bold text-primary">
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
