export default function Portrait({ id }: { id: string }) {
  const short = id === "A2";
  const bun = id === "A3";
  const skin = short ? "#bf754f" : bun ? "#ebaa80" : "#d68a62";
  return (
    <svg className={"portrait " + id} viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="28" fill="currentColor" />
      {bun && <circle cx="29" cy="11" r="9" fill="#24233a" />}
      {!short && (
        <path d="M9 48Q12 41 12 26C11 2 44 2 44 26L47 48Z" fill="#222339" />
      )}
      <path
        d="M6 58Q8 41 28 41T50 58"
        fill={short ? "#314887" : bun ? "#ae443e" : "#066862"}
      />
      <path d="M23 36V44Q28 51 33 44V36" fill={skin} />
      <rect x="13" y="25" width="30" height="7" rx="3" fill={skin} />
      <rect x="16" y="13" width="24" height="28" rx="12" fill={skin} />
      <path
        fill="#222339"
        d={
          short
            ? "M15 27Q7 13 18 12Q20 4 28 9Q43 5 42 19L40 27L37 19Q28 23 18 19Z"
            : bun
              ? "M15 27Q9 9 27 10Q45 8 41 27Q31 24 28 16Q23 25 15 27"
              : "M14 28Q11 8 28 9Q44 9 42 29L33 17Q27 24 14 28"
        }
      />
      <g stroke="#272033" strokeWidth="2" strokeLinecap="round">
        <path d="M23 28v1M33 28v1" />
      </g>
      <path
        d="M25 34Q28 37 31 34"
        fill="none"
        stroke="#692f2b"
        strokeLinecap="round"
        strokeWidth="1.4"
      />
      {short && (
        <g stroke="#20233a" fill="none">
          <circle cx="22" cy="28" r="4" />
          <circle cx="34" cy="28" r="4" />
          <path d="M26 28h4" />
        </g>
      )}
    </svg>
  );
}
