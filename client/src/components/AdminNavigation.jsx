import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Flag,
  LayoutDashboard,
  MessageSquare,
  Package,
  Settings,
  Users,
  Wallet,
} from "lucide-react";

const LINKS = [
  ["/admin/dashboard", "Overview", LayoutDashboard],
  ["/admin/users", "Users", Users],
  ["/admin/products", "Listings", Package],
  ["/admin/rentals", "Rentals", CalendarDays],
  ["/admin/complaints", "Complaints", Flag],
  ["/admin/reports", "Reports", BarChart3],
  ["/admin/wallet", "Wallet", Wallet],
  ["/messages", "Messages", MessageSquare],
  ["/admin/settings", "Settings", Settings],
];

// Kept as a no-op export so App.jsx remains clean while navigation lives in
// the centered floating pill bar (Option E: Floating Pill Studio).
export function AdminRail() {
  return null;
}

// Desktop: brand mark + centered glassmorphic floating pill nav with sliding dark pill.
// Tablet/Phone: brand mark + section switcher dropdown pill.
export function AdminSwitcher() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const switcherRef = useRef(null);
  const pillNavRef = useRef(null);
  const gliderRef = useRef(null);
  const current = LINKS.find(([to]) => to === pathname)?.[1] || "Overview";

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown") {
        if (event.key !== "Escape") return;
        switcherRef.current?.querySelector("button")?.focus();
      } else if (switcherRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  useLayoutEffect(() => {
    const nav = pillNavRef.current;
    const glider = gliderRef.current;
    if (!nav || !glider) return undefined;
    const place = () => {
      const active = nav.querySelector('[aria-current="page"]');
      glider.hidden = !active;
      if (!active) return;
      glider.style.width = `${active.offsetWidth}px`;
      glider.style.height = `${active.offsetHeight}px`;
      glider.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    };
    place();
    const frame = requestAnimationFrame(() => {
      glider.dataset.ready = "true";
    });
    const observer = new ResizeObserver(place);
    observer.observe(nav);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  return (
    <div className="admin-studio-nav-wrap">
      {/* Desktop brand */}
      <Link
        to="/admin/dashboard"
        aria-label="Rent-A-Way admin overview"
        className="admin-studio-brand"
      >
        <img src="/logo.png" alt="" width="34" height="34" />
        <span className="admin-studio-brand-name">Rent-A-Way</span>
      </Link>

      {/* Desktop centered floating pill navigation */}
      <nav
        ref={pillNavRef}
        aria-label="Workspace navigation"
        className="admin-pill-nav"
      >
        <span
          ref={gliderRef}
          aria-hidden="true"
          className="admin-pill-glider"
        />
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} end className="admin-pill-link">
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Compact screens: section dropdown pill */}
      <div ref={switcherRef} className="admin-switcher">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-sections"
          onClick={() => setOpen((value) => !value)}
        >
          <img src="/logo.png" alt="" width="30" height="30" />
          <span className="sr-only">Sections, current page: </span>
          <span>{current}</span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        {open && (
          <nav
            id="admin-sections"
            aria-label="Workspace sections"
            className="admin-sections menu-enter [--enter-offset:-4px]"
          >
            {LINKS.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} end onClick={() => setOpen(false)}>
                <Icon size={17} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
