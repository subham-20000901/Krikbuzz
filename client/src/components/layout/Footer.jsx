
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowUpRight } from 'lucide-react';
import LeagueLogo from '../home/LeagueLogo';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/#teams', label: 'Teams' },
  { to: '/#schedule', label: 'Schedule' },
  { to: '/match/demo', label: 'Live Match' },
  { to: '/leaderboard', label: 'Leaderboard' },
];

export default function Footer() {
  const { user } = useSelector((state) => state.auth);

  const footerLinks =
    user?.role === 'admin'
      ? [...LINKS, { to: '/admin', label: 'Admin' }]
      : LINKS;

  return (
    <footer className="w-full border-t border-line bg-ink">
      {/* Main Footer */}
      <div className="kb-gutter">
        <div className="flex flex-col justify-between gap-8 py-9 md:flex-row md:items-center lg:py-11">
          {/* Brand */}
          <div className="flex max-w-md flex-col gap-3">
            <LeagueLogo />

            <p className="max-w-[420px] text-xs leading-6 text-[#7d8375]">
              The official Krikbuzz Live match centre. Live scores,
              ball-by-ball AI commentary, predictions and grounded
              match insights.
            </p>
          </div>

          {/* Navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end lg:gap-x-7"
          >
            {footerLinks.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="group inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#8a8f82] transition-colors duration-200 hover:text-lime-300"
              >
                {link.label}

                <ArrowUpRight
                  className="h-3 w-3 opacity-50 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="border-t border-line/70">
        <div className="kb-gutter">
          <div className="flex flex-col gap-2 py-4 text-[10px] font-medium tracking-wide text-[#6e7468] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:text-[11px]">
            <p>
              &copy; {new Date().getFullYear()} Krikbuzz Live. All rights reserved.
            </p>

            <p className="text-[#858b7c]">
              Data-grounded AI <span className="px-1.5 text-lime-400/60">·</span>
              Gemini-powered commentary
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
