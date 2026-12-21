import { UsersRound } from "lucide-react";
import "./style.css";
export const metadata = { title: "Ops Queue | QuickOps" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <div>
            <b>
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle
                  cx="17"
                  cy="17"
                  r="12"
                  fill="none"
                  stroke="#112c50"
                  strokeWidth="8"
                />
                <path
                  d="M5 17A12 12 0 0 1 27 10"
                  stroke="#009685"
                  strokeWidth="8"
                  fill="none"
                />
                <path d="M19 19L32 32" stroke="#f37258" strokeWidth="7" />
              </svg>
              QuickOps
            </b>
            <span>India</span>
            <div className="team">
              <UsersRound /> Engineering assessment
            </div>
          </div>
        </header>
        {children}
        <div className="credit">
          Prepared for Jyot Delvadiya and the QuickOps India HR team
        </div>
      </body>
    </html>
  );
}
