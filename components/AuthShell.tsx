import { Icon } from "./ui";

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="login-screen">
      <div className="login-main">
        <div className="login-left">
          <div className="login-brand">
            <span className="brand-mark" aria-hidden="true">
              <Icon name="calendar" size={26} strokeWidth={2.1} />
            </span>
            <span className="name">Planorama</span>
          </div>
          <p className="login-tag">Plan smarter. Meet better.</p>

          <svg className="login-illus" viewBox="0 0 460 300" role="img" aria-label="Student planning on a laptop beside a calendar and clock">
            <ellipse cx="120" cy="170" rx="115" ry="95" fill="#E9E3F8" />
            <circle cx="360" cy="70" r="40" fill="none" stroke="#D8CCF4" strokeWidth="2" strokeDasharray="5 7" />
            <g>
              <rect x="150" y="60" width="170" height="160" rx="16" fill="#EDE7FB" stroke="#C9B8F0" strokeWidth="3" />
              <rect x="150" y="60" width="170" height="38" rx="16" fill="#7C3AED" />
              <rect x="150" y="82" width="170" height="16" fill="#7C3AED" />
              <rect x="175" y="46" width="10" height="26" rx="5" fill="#5B21B6" />
              <rect x="215" y="46" width="10" height="26" rx="5" fill="#5B21B6" />
              <rect x="255" y="46" width="10" height="26" rx="5" fill="#5B21B6" />
              <rect x="295" y="46" width="10" height="26" rx="5" fill="#5B21B6" />
              <g fill="#D8CCF4">
                <rect x="168" y="112" width="26" height="22" rx="5" /><rect x="202" y="112" width="26" height="22" rx="5" />
                <rect x="236" y="112" width="26" height="22" rx="5" fill="#7C3AED" /><rect x="270" y="112" width="26" height="22" rx="5" />
                <rect x="168" y="142" width="26" height="22" rx="5" /><rect x="202" y="142" width="26" height="22" rx="5" />
                <rect x="236" y="142" width="26" height="22" rx="5" /><rect x="270" y="142" width="26" height="22" rx="5" fill="#A78BFA" />
                <rect x="168" y="172" width="26" height="22" rx="5" fill="#B7A4EC" /><rect x="202" y="172" width="26" height="22" rx="5" />
              </g>
              <path d="m242 120 6 7 10-11" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="283" cy="183" r="12" fill="none" stroke="#6D28D9" strokeWidth="3" />
            </g>
            <g>
              <circle cx="368" cy="185" r="42" fill="#fff" stroke="#C9B8F0" strokeWidth="4" />
              <circle cx="368" cy="185" r="4" fill="#5B21B6" />
              <path d="M368 185V160M368 185l18 12" stroke="#5B21B6" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g>
              <path d="M38 235c0-22 14-36 14-36s13 14 13 36" fill="#8B5CF6" opacity=".7" />
              <path d="M52 240c-16-8-34-4-34-4s7 17 26 20" fill="#6D28D9" opacity=".55" />
              <path d="M40 262h26l-4 30H44z" fill="#7C3AED" />
            </g>
            <g>
              <path d="M96 292c0-30 22-46 44-46s44 16 44 46z" fill="#7C3AED" />
              <circle cx="140" cy="216" r="24" fill="#F3D4C2" />
              <path d="M116 214c0-16 11-26 24-26s24 10 24 26c0 0-7-9-24-9s-24 9-24 9z" fill="#2B2140" />
              <path d="M164 210c6 2 8 9 4 13" fill="none" stroke="#2B2140" strokeWidth="7" strokeLinecap="round" />
              <rect x="112" y="258" width="58" height="30" rx="6" fill="#4C3A6B" />
              <rect x="106" y="284" width="70" height="8" rx="4" fill="#8E85A6" />
            </g>
          </svg>

          <div className="quote-card">
            <span className="qm" aria-hidden="true">&ldquo;</span>
            <span>&quot;A good plan today builds a better tomorrow.&quot;</span>
          </div>
        </div>

        <div className="login-card">{children}</div>
      </div>

      <footer className="login-footer">
        <div className="login-feats">
          <span><Icon name="shield" size={17} /> Secure</span>
          <span><Icon name="clock" size={17} /> Smart Scheduling</span>
          <span><Icon name="users" size={17} /> Better Together</span>
        </div>
        <p className="copyright">© 2024 Planorama. All rights reserved.</p>
      </footer>
    </div>
  );
}
