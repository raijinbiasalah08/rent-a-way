export default function WorkspacePage({
  eyebrow,
  title,
  description,
  action,
  children,
}) {
  return (
    <div className="ledger-content">
      <header className="workspace-page-head flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <span className="ledger-eyebrow">{eyebrow}</span>}
          <h1 className="break-words">{title}</h1>
          {description && (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#5c687e]">
              {description}
            </p>
          )}
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function WorkspaceEmpty({ icon: Icon, title, children }) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-12 text-center sm:py-14">
      <span className="mb-1 grid h-12 w-12 place-items-center rounded-2xl bg-[#fff7e0] text-[#966200] border border-[#f5d57a]/60">
        <Icon size={22} aria-hidden="true" />
      </span>
      <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
        {title}
      </h2>
      <div className="max-w-sm text-sm leading-relaxed text-[#5c687e]">
        {children}
      </div>
    </div>
  );
}
