import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import WorkspacePage, { WorkspaceEmpty } from "./WorkspacePage";
import {
  Search,
  X,
  Inbox,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import { PAGE_SIZES } from "../hooks/usePagedList";

export const adminActionClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50";

const formatNumber = new Intl.NumberFormat("en-PH").format;

export function AdminBadge({
  children,
  className = "bg-slate-100 text-slate-700",
}) {
  return (
    <span
      className={`inline-flex max-w-full whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {children}
    </span>
  );
}

// Coloured dot + label, lighter than a badge for on/off states.
export function AdminStatus({ active, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${active ? "text-emerald-700" : "text-slate-500"}`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`}
      />
      {children}
    </span>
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

// Summary number cards shown above a records table.
const STAT_COLUMNS = {
  3: "sm:grid-cols-3",
  4: "md:grid-cols-4",
  5: "md:grid-cols-3 lg:grid-cols-5",
};
export function AdminStats({ items }) {
  return (
    <dl
      className={`grid grid-cols-2 gap-3 ${STAT_COLUMNS[items.length] || "md:grid-cols-4"}`}
    >
      {items.map(({ label, value, icon: Icon, tone = "text-[#233f74]" }) => (
        <div
          key={label}
          className="workspace-surface flex min-w-0 items-center gap-3 p-3 sm:p-4"
        >
          {Icon && (
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 ${tone}`}
            >
              <Icon size={18} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <dt className="truncate text-xs font-semibold text-slate-600">
              {label}
            </dt>
            <dd className="text-xl font-bold tabular-nums text-slate-900">
              {value == null ? (
                <span className="mt-1 block h-6 w-10 rounded bg-slate-200 motion-safe:animate-pulse">
                  <span className="sr-only">Loading</span>
                </span>
              ) : (
                formatNumber(value)
              )}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

// Single-choice filter shown as pill buttons, each with an optional count.
export function AdminChips({ label, value, onChange, options }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value || "all"}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold capitalize transition-colors ${
                selected
                  ? "border-[#14263f] bg-[#14263f] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {option.label}
              {option.count != null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${selected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}
                >
                  {formatNumber(option.count)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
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
  "inline-flex h-11 min-w-11 items-center justify-center rounded-lg border px-2 text-xs font-semibold tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40";

export function AdminPagination({ list, noun }) {
  const { page, setPage, pageSize, setPageSize, total, totalPages, data } =
    list;
  const sizeId = useId();
  const singular = noun.replace(/s$/, "");
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = (page - 1) * pageSize + data.length;
  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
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
            className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm"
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
  noun,
  icon: Icon,
  list,
  columns,
  search,
  setSearch,
  searchLabel,
  filters,
  filtered,
  onReset,
  action,
  stats,
  emptyDescription,
  emptyAction,
  children,
}) {
  const { data, loading, error, pageSize, reload } = list;
  // Keep the current rows on screen while the next page or filter loads.
  const firstLoad = loading && !data.length;
  return (
    <WorkspacePage title={title} description={description} action={action}>
      {stats}
      <section
        aria-label={`${title} records`}
        className="workspace-surface min-w-0 overflow-hidden"
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 lg:flex-row lg:items-center">
          {setSearch && (
            <div className="relative min-w-0 lg:w-80 lg:shrink-0">
              <label htmlFor={`admin-${noun}-search`} className="sr-only">
                {searchLabel}
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id={`admin-${noun}-search`}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchLabel}
                className="h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white pl-9 pr-11 text-base focus:border-blue-600 sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">{filters}</div>
          {filtered && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-11 shrink-0 self-start rounded-lg px-2 text-sm font-semibold text-blue-800 hover:bg-blue-50 lg:self-auto"
            >
              Reset filters
            </button>
          )}
        </div>
        <div
          aria-busy={loading}
          className={`admin-records-body ${loading && !firstLoad ? "opacity-50" : ""}`}
        >
          {firstLoad ? (
            <div role="status">
              <span className="sr-only">Loading {noun}…</span>
              <div className="divide-y divide-slate-100">
                {Array.from({ length: Math.min(pageSize || 10, 6) }, (_, n) => (
                  <div key={n} className="flex items-center gap-3 px-4 py-4">
                    <div className="h-9 w-9 shrink-0 rounded-full bg-slate-100 motion-safe:animate-pulse" />
                    <div className="grid flex-1 gap-2">
                      <div className="h-3 w-1/3 rounded bg-slate-100 motion-safe:animate-pulse" />
                      <div className="h-3 w-1/5 rounded bg-slate-100 motion-safe:animate-pulse" />
                    </div>
                    <div className="hidden h-6 w-20 rounded-full bg-slate-100 motion-safe:animate-pulse sm:block" />
                  </div>
                ))}
              </div>
            </div>
          ) : error ? (
            <div role="alert" className="px-6 py-12 text-center">
              <AlertCircle className="mx-auto mb-3 text-red-500" />
              <h2 className="font-semibold text-slate-900">
                Couldn’t load {noun}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Check your connection and try again.
              </p>
              <button onClick={reload} className={`${adminActionClass} mt-5`}>
                Try again
              </button>
            </div>
          ) : !data.length ? (
            <WorkspaceEmpty
              icon={Inbox}
              title={filtered ? `No matching ${noun}` : `No ${noun} yet`}
            >
              <p>
                {filtered
                  ? "Change or clear your filters to see more results."
                  : emptyDescription || `New ${noun} will appear here.`}
              </p>
              {filtered ? (
                <button
                  onClick={onReset}
                  className={`${adminActionClass} mt-5`}
                >
                  Reset filters
                </button>
              ) : (
                emptyAction && <div className="mt-5">{emptyAction}</div>
              )}
            </WorkspaceEmpty>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 lg:hidden">
                {data.map((record) => (
                  <li key={record.id} className="min-w-0 px-4 py-4">
                    <div className="mb-3 flex min-w-0 items-center gap-3">
                      {Icon && (
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                          <Icon size={18} aria-hidden="true" />
                        </div>
                      )}
                      <h2 className="min-w-0 flex-1 break-words text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">
                        {columns[0].render(record)}
                      </h2>
                    </div>
                    <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3">
                      {columns.slice(1).map((column) => (
                        <div
                          key={column.key}
                          className={`min-w-0 ${column.wide ? "col-span-2" : ""}`}
                        >
                          <dt className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {column.label}
                          </dt>
                          <dd className="break-words text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">
                            {column.render(record)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto lg:block">
                <table className="admin-table w-full text-left text-sm">
                  <caption className="sr-only">{title}</caption>
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <tr>
                      {columns.map((column) => (
                        <th
                          scope="col"
                          key={column.key}
                          className={`px-4 py-3 font-semibold ${column.align === "right" ? "text-right" : ""}`}
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.map((record) => (
                      <tr
                        key={record.id}
                        className="transition-colors hover:bg-slate-50 focus-within:bg-slate-50"
                      >
                        {columns.map((column) => (
                          <td
                            key={column.key}
                            className={`max-w-xs break-words px-4 py-3 align-middle text-slate-700 [overflow-wrap:anywhere] ${column.align === "right" ? "text-right" : ""}`}
                          >
                            {column.render(record)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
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

export function AdminFilter({ label, value, onChange, children }) {
  const id = useId();
  return (
    <label className="block min-w-0 sm:w-44">
      <span id={id} className="sr-only">
        {label}
      </span>
      <select
        aria-labelledby={id}
        value={value}
        onChange={onChange}
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base focus:border-blue-600 sm:text-sm"
      >
        {children}
      </select>
    </label>
  );
}
