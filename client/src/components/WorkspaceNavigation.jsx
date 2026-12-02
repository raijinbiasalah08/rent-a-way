import { useLayoutEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Compass,
  MessageSquare,
  Users,
  Settings,
  Heart,
  Plus,
  MapPin,
  CalendarDays,
  Flag,
  BarChart3,
  Wallet,
} from "lucide-react";

// Keeps the admin nav's highlight aligned with the current link, including when
// the links wrap or resize. The first placement is not animated.
function useGlider(pathname) {
  const linksRef = useRef(null);
  const gliderRef = useRef(null);
  useLayoutEffect(() => {
    const links = linksRef.current;
    const glider = gliderRef.current;
    if (!links || !glider) return undefined;
    const place = () => {
      const active = links.querySelector('[aria-current="page"]');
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
    observer.observe(links);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);
  return { linksRef, gliderRef };
}

export default function WorkspaceNavigation({ role }) {
  const { pathname } = useLocation();
  const { linksRef, gliderRef } = useGlider(pathname);
  const prefix =
    role === "customer" && pathname.startsWith("/renter/")
      ? "/renter"
      : `/${role}`;
  const supplier = role === "supplier";
  const links =
    role === "admin"
      ? [
          ["/admin/dashboard", "Overview", LayoutDashboard],
          ["/admin/users", "Users", Users],
          ["/admin/products", "Listings", Package],
          ["/admin/rentals", "Rentals", CalendarDays],
          ["/admin/complaints", "Complaints", Flag],
          ["/admin/reports", "Reports", BarChart3],
          ["/admin/wallet", "Wallet", Wallet],
          ["/messages", "Messages", MessageSquare],
          ["/admin/settings", "Settings", Settings],
        ]
      : [
          [`${prefix}/dashboard`, "Overview", LayoutDashboard],
          [`${prefix}/rentals`, supplier ? "Requests" : "My rentals", Package],
          [
            supplier ? "/supplier/products" : "/browse",
            supplier ? "Inventory" : "Browse",
            Compass,
          ],
          ...(supplier
            ? [["/supplier/products/new", "Add equipment", Plus]]
            : [[`${prefix}/favorites`, "Saved gear", Heart]]),
          ["/messages", "Messages", MessageSquare],
          ["/community", "Community", Users],
          ["/map", "Map", MapPin],
          [`${prefix}/profile`, "Settings", Settings],
        ];
  return (
    <nav
      aria-label="Workspace navigation"
      className="ledger-nav hidden md:block"
    >
      <div
        ref={linksRef}
        className={`ledger-nav-links ${role === "admin" ? "ledger-nav-links-admin" : ""}`}
      >
        {role === "admin" && (
          <span ref={gliderRef} aria-hidden="true" className="ledger-nav-glider" />
        )}
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end className="ledger-nav-link">
            <Icon size={16} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
