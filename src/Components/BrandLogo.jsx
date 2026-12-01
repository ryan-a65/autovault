function BrandLogo({ size = 34 }) {
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="avGold" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path
          d="M24 3L41 10.5V23.5C41 33.8 33.7 41.8 24 45C14.3 41.8 7 33.8 7 23.5V10.5L24 3Z"
          fill="#111827"
          stroke="url(#avGold)"
          strokeWidth="2.4"
        />
        <path
          d="M13.5 26.5C15.5 22.2 19.3 19.5 24.5 19.5C29.4 19.5 32.8 21.8 35 25.5H36.5C37.3 25.5 38 26.2 38 27V29C38 29.6 37.5 30 37 30H34.6C34.1 31.7 32.6 33 30.8 33C29 33 27.5 31.7 27 30H20.5C20 31.7 18.5 33 16.7 33C14.9 33 13.4 31.7 12.9 30H11C10.4 30 10 29.6 10 29V27.5C10 26.9 10.5 26.5 11.1 26.5H13.5Z"
          fill="url(#avGold)"
        />
        <path
          d="M16.8 25.5H29.8C28.3 22.8 26.3 21.6 24.2 21.6C21.2 21.6 18.7 23 16.8 25.5Z"
          fill="#111827"
        />
        <circle cx="16.7" cy="29.8" r="2" fill="#111827" />
        <circle cx="30.8" cy="29.8" r="2" fill="#111827" />
      </svg>
      <span className="d-flex flex-column lh-1">
        <span className="fw-bold text-white tracking-wide" style={{ fontSize: "1.1rem", letterSpacing: "0.06em" }}>
          AUTOVAULT
        </span>
        <span className="text-warning fw-semibold" style={{ fontSize: "0.62rem", letterSpacing: "0.24em" }}>
          MOTORS
        </span>
      </span>
    </span>
  );
}

export default BrandLogo;
