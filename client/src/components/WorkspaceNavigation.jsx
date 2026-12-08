import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ChevronDown,
  Compass,
  Heart,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Settings,
  Users,
} from "lucide-react";

export default function WorkspaceNavigation({ role }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const switcherRef = useRef(null);
  const pillNavRef = useRef(null);
  const gliderRef = useRef(null);

  const prefix =
    role === "customer" && pathname.startsWith("/renter/")
      ? "/renter"
      : `/${role}`;
  const supplier = role === "supplier";

  const links = [
    [`${prefix}/dashboard`, "Overview", LayoutDashboard],
    [`${prefix}/rentals`, supplier ? "Requests" : "My rentals", Package],
    [
      supplier ? "/supplier/products" : "/browse",
      supplier ? "Inventory" : "Browse",
      Compass,
    ],
    ...(supplier
      ? [["/supplier/products/new", "Add gear", Plus]]
      : [[`${prefix}/favorites`, "Saved", Heart]]),
    ["/messages", "Messages", MessageSquare],
    ["/community", "Community", Users],
    ["/map", "Roxas map", MapPin],
    [`${prefix}/profile`, "Settings", Settings],
  ];

  const current =
    links.find(
      ([to]) => pathname === to || (to !== "/" && pathname.startsWith(`${to}/`)),
    )?.[1] || "Overview";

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
  }, [pathname, role]);

  return (
    <div className="workspace-studio-nav-wrap">
      {/* Desktop brand */}
      <Link
        to={`${prefix}/dashboard`}
        aria-label={`Rent-A-Way ${supplier ? "supplier" : "renter"} overview`}
        className="workspace-studio-brand"
      >
        <img src="/logo.png" alt="" width="34" height="34" />
        <span className="workspace-studio-brand-name">Rent-A-Way</span>
      </Link>

      {/* Desktop centered floating pill navigation with sliding dark glider */}
      <nav
        ref={pillNavRef}
        aria-label="Workspace navigation"
        className="workspace-pill-nav"
      >
        <span
          ref={gliderRef}
          aria-hidden="true"
          className="workspace-pill-glider"
        />
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end className="workspace-pill-link">
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Compact / Tablet / Mobile: rounded section dropdown pill */}
      <div ref={switcherRef} className="workspace-switcher">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="workspace-sections"
          onClick={() => setOpen((value) => !value)}
        >
          <img src="/logo.png" alt="" width="30" height="30" />
          <span className="sr-only">Workspace sections, current page: </span>
          <span>{current}</span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        {open && (
          <nav
            id="workspace-sections"
            aria-label="Workspace sections"
            className="workspace-sections menu-enter [--enter-offset:-4px]"
          >
            {links.map(([to, label, Icon]) => (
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
