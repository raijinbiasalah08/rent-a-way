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

// Desktop: a slim rail with every section. One highlight glides between them;
// its first placement is not animated.
export function AdminRail() {
  const { pathname } = useLocation();
  const railRef = useRef(null);
  const gliderRef = useRef(null);
  useLayoutEffect(() => {
    const rail = railRef.current;
    const glider = gliderRef.current;
    const place = () => {
      const active = rail.querySelector('[aria-current="page"]');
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
    observer.observe(rail);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  return (
    <nav ref={railRef} aria-label="Workspace navigation" className="admin-rail">
      <span ref={gliderRef} aria-hidden="true" className="admin-rail-glider" />
      <Link to="/" aria-label="Rent-A-Way home" className="admin-rail-logo">
        <img src="/logo.png" alt="" width="48" height="48" />
      </Link>
      {LINKS.map(([to, label, Icon]) => (
        <NavLink key={to} to={to} end className="admin-rail-link">
          <Icon size={20} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

// Phones: the page name opens a list of every section.
export function AdminSwitcher() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LINKS.find(([to]) => to === pathname)?.[1] || "Menu";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown") {
        if (event.key !== "Escape") return;
        ref.current?.querySelector("button")?.focus();
      } else if (ref.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="admin-switcher">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="admin-sections"
        onClick={() => setOpen((value) => !value)}
      >
        <img src="/logo.png" alt="" width="36" height="36" />
        <span className="sr-only">Sections, current page: </span>
        {current}
        <ChevronDown
          size={18}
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
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
