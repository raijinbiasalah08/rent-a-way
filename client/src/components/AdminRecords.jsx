import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import WorkspacePage from "./WorkspacePage";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import { PAGE_SIZES } from "../hooks/usePagedList";

export const adminActionClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50";

const formatNumber = new Intl.NumberFormat("en-PH").format;

const TONES = {
  green: "text-emerald-800",
  amber: "text-amber-800",
  blue: "text-blue-700",
  violet: "text-violet-700",
  red: "text-red-700",
  grey: "text-slate-600",
};
export const RENTAL_TONES = {
  pending: "amber",
  approved: "blue",
  active: "green",
  completed: "grey",
  returned: "violet",
  cancelled: "red",
  declined: "red",
  rejected: "red",
};

// A coloured dot and a word.
export function AdminState({ tone = "grey", children }) {
  return (
    <span className={`daybook-state ${TONES[tone] || TONES.grey}`}>
      {children}
    </span>
  );
}

// The sentence that opens each page. Until its numbers load it shows the page
// name, so a failed request still leaves a sensible heading.
export function AdminHeadline({ page, eyebrow, lead, accent }) {
  return (
    <>
      <Helmet>
        <title>{`${page} | Rent-A-Way admin`}</title>
      </Helmet>
      {lead ? (
        <>
          <span className="studio-eyebrow block">{eyebrow || page}</span>
          {lead} {accent && <em>{accent}</em>}
        </>
      ) : (
        page
      )}
    </>
  );
}

const AVATAR_TONES = [
  "bg-blue-100 text-blue-800",
  "bg-emerald-100 text-emerald-800",
  "bg-amber-100 text-amber-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
];
export function AdminAvatar({ name }) {
  const initials =
    String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
  const tone =
    AVATAR_TONES[
      [...String(name || "")].reduce((n, ch) => n + ch.charCodeAt(0), 0) %
        AVATAR_TONES.length
    ];
  return (
    <span
      aria-hidden="true"
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${tone}`}
    >
      {initials}
    </span>
  );
}

export function adminDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

// Single-choice filter written as words, each with an optional count.
export function AdminChips({ label, value, onChange, options }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="daybook-words">
        {options.map((option) => (
          <button
            key={option.value || "all"}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            <span className="daybook-chip-label">{option.label}</span>
            {option.count != null && (
              <span className="daybook-chip-count tabular-nums">
                {formatNumber(option.count)}
              </span>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function monthOf(record) {
  const date = new Date(record.created_at);
  return Number.isNaN(date.getTime())
    ? "Undated"
    : date.toLocaleDateString("en-PH", { month: "long", year: "numeric" });
}

// Records in their given order, with a heading wherever the month (or a custom
// group) changes.
export function AdminEntries({ records, entry, groupOf = monthOf }) {
  const groups = [];
  for (const record of records) {
    const label = groupOf(record) || monthOf(record);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.records.push(record);
    else groups.push({ label, records: [record] });
  }
  return groups.map((group, index) => (
    <section key={`${group.label}-${index}`} className="daybook-group">
      <h2 className="daybook-month">{group.label}</h2>
      <ul>
        {group.records.map((record) => {
          const { media, title, sub, meta, state, actions } = entry(record);
          return (
            <li key={record.id} className="daybook-entry">
              {media}
              <div className="min-w-0">
                <h3>{title}</h3>
                {sub && <p className="daybook-sub">{sub}</p>}
              </div>
              <div className="daybook-meta">{meta}</div>
              {state}
              <div className="daybook-actions">{actions}</div>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

export function AdminSkeleton({ noun, rows = 6 }) {
  return (
    <div
      role="status"
      className="overflow-hidden rounded-[20px] border border-slate-200/80 bg-white px-5"
    >
      <span className="sr-only">Loading {noun}…</span>
      {Array.from({ length: rows }, (_, n) => (
        <div
          key={n}
          className="flex items-center gap-4 border-b border-slate-100 py-4 last:border-b-0"
        >
          <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100 motion-safe:animate-pulse" />
          <div className="grid flex-1 gap-2">
            <div className="h-3.5 w-1/3 rounded-full bg-slate-100 motion-safe:animate-pulse" />
            <div className="h-3 w-1/4 rounded-full bg-slate-100 motion-safe:animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

// "⋯" button that opens a small action menu. Positioned with `fixed` so the
// table's horizontal scroll container can't clip it.
export function AdminRowMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight || 0;
    const below = rect.bottom + 6 + menuHeight < window.innerHeight;
    setPosition({
      top: below ? rect.bottom + 6 : rect.top - 6 - menuHeight,
      right: Math.max(8, window.innerWidth - rect.right),
    });
  }, [open]);

  useEffect(() => {
    if (open && position)
      menuRef.current
        ?.querySelector("button")
        ?.focus({ preventScroll: true });
  }, [open, position]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (
        event.type !== "resize" &&
        (menuRef.current?.contains(event.target) ||
          buttonRef.current?.contains(event.target))
      )
        return;
      setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  useEffect(() => {
    if (!open) setPosition(null);
  }, [open]);

  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={`${adminActionClass} w-11 px-0`}
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          style={{
            top: position?.top ?? 0,
            right: position?.right ?? 0,
            visibility: position ? "visible" : "hidden",
          }}
          className="fixed z-50 min-w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
        >
          {visible.map(({ label: itemLabel, icon: Icon, onClick, danger }) => (
            <button
              key={itemLabel}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onClick();
              }}
              className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium hover:bg-slate-100 focus:bg-slate-100 focus:outline-none ${danger ? "text-red-700" : "text-slate-800"}`}
            >
              {Icon && <Icon size={16} aria-hidden="true" />}
              {itemLabel}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// Page numbers with ellipses: 1 … 4 5 6 … 12
function pageNumbers(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => pages.add(n));
  if (page >= totalPages - 2)
    [totalPages - 1, totalPages - 2, totalPages - 3].forEach((n) =>
      pages.add(n),
    );
  const sorted = [...pages]
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
  const result = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) result.push(`gap-${n}`);
    result.push(n);
  });
  return result;
}

const pagerButton =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2.5 text-xs font-semibold tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40";

export function AdminPagination({ list, noun }) {
  const { page, setPage, pageSize, setPageSize, total, totalPages, data } =
    list;
  const sizeId = useId();
  const singular = noun.replace(/s$/, "");
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = (page - 1) * pageSize + data.length;
  return (
    <div className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
        <p role="status">
          Showing{" "}
          <span className="font-semibold tabular-nums text-slate-900">
            {first}–{last}
          </span>{" "}
          of{" "}
          <span className="font-semibold tabular-nums text-slate-900">
            {formatNumber(total)}
          </span>{" "}
          {total === 1 ? singular : noun}
        </p>
        <label htmlFor={sizeId} className="flex items-center gap-2">
          Rows per page
          <select
            id={sizeId}
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value)}
            className="h-10 rounded-full border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
      {totalPages > 1 && (
        <nav
          aria-label={`${noun} pages`}
          className="flex items-center justify-between gap-1 sm:justify-end"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className={`${pagerButton} border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="px-2 text-xs font-semibold text-slate-700 sm:hidden">
            Page {page} of {totalPages}
          </span>
          <div className="hidden items-center gap-1 sm:flex">
            {pageNumbers(page, totalPages).map((n) =>
              typeof n === "string" ? (
                <span
                  key={n}
                  aria-hidden="true"
                  className="w-6 text-center text-xs text-slate-400"
                >
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  aria-label={`Page ${n}`}
                  aria-current={n === page ? "page" : undefined}
                  onClick={() => setPage(n)}
                  className={`${pagerButton} ${
                    n === page
                      ? "border-[#14263f] bg-[#14263f] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {n}
                </button>
              ),
            )}
          </div>
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className={`${pagerButton} border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}

export default function AdminRecords({
  title,
  description,
  headerAction,
  summary,
  noun,
  list,
  entry,
  groupOf,
  search,
  setSearch,
  searchLabel,
  filters,
  filtered,
  onReset,
  action,
  emptyIcon: EmptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}) {
  const { data, loading, error, pageSize, reload } = list;
  // Keep the current rows on screen while the next page or filter loads.
  const firstLoad = loading && !data.length;
  const hasToolbar = Boolean(filters || setSearch || action);
  return (
    <WorkspacePage
      title={title}
      description={description}
      action={headerAction}
    >
      {summary}
      {hasToolbar && (
        <div className="admin-toolbar">
          {filters && <div className="admin-toolbar-filters">{filters}</div>}
          {(setSearch || action) && (
            <div className="admin-toolbar-search">
              {setSearch && (
                <div className="daybook-search min-w-0 flex-1">
                  <label htmlFor={`admin-${noun}-search`} className="sr-only">
                    {searchLabel}
                  </label>
                  <Search size={17} aria-hidden="true" />
                  <input
                    id={`admin-${noun}-search`}
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={searchLabel}
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
              )}
              {action}
            </div>
          )}
        </div>
      )}
      <section aria-label={`${noun} records`} className="min-w-0">
        <div
          aria-busy={loading}
          className={`admin-records-body ${loading && !firstLoad ? "opacity-50" : ""}`}
        >
          {firstLoad ? (
            <AdminSkeleton noun={noun} rows={Math.min(pageSize || 10, 6)} />
          ) : error ? (
            <div role="alert" className="daybook-empty">
              <h2>Couldn’t load {noun}</h2>
              <p>Check your connection and try again.</p>
              <button type="button" onClick={reload} className="daybook-link">
                Try again
              </button>
            </div>
          ) : !data.length ? (
            <div className="daybook-empty">
              {EmptyIcon && (
                <span className="daybook-empty-icon">
                  <EmptyIcon size={22} aria-hidden="true" />
                </span>
              )}
              <h2>
                {filtered
                  ? `No matching ${noun}`
                  : emptyTitle || `No ${noun} yet`}
              </h2>
              <p>
                {filtered
                  ? "Change or clear your filters to see more results."
                  : emptyDescription || `New ${noun} will appear here.`}
              </p>
              {filtered ? (
                <button type="button" onClick={onReset} className="daybook-link">
                  Reset filters
                </button>
              ) : (
                emptyAction
              )}
            </div>
          ) : (
            <AdminEntries records={data} entry={entry} groupOf={groupOf} />
          )}
        </div>
        {!firstLoad && !error && list.total > 0 && (
          <AdminPagination list={list} noun={noun} />
        )}
      </section>
      {children}
    </WorkspacePage>
  );
}
