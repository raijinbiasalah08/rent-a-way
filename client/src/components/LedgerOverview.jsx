import { Link } from "react-router-dom";

export default function LedgerOverview({
  eyebrow,
  title,
  subtitle,
  groups,
  action,
  loading,
  children,
}) {
  return (
    <section className="ledger-overview" aria-label={title}>
      <div className="ledger-heading">
        <div>
          {eyebrow && <span className="ledger-eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {subtitle && <p className="ledger-subtitle">{subtitle}</p>}
        </div>
        <div className="ledger-heading-actions">
          {children}
          {action && (
            <Link className="ledger-action" to={action.to}>
              {action.label}
            </Link>
          )}
        </div>
      </div>
      <div className="ledger-summary" aria-busy={loading}>
        {groups.map(({ title: groupTitle, items }, idx) => (
          <section
            className={`ledger-panel${idx === 0 ? " is-hero" : ""}`}
            key={groupTitle}
          >
            <h2>{groupTitle}</h2>
            <dl className="ledger-counts">
              {items.map(({ label, value, highlight }) => (
                <div
                  key={label}
                  className={highlight ? "ledger-count-highlight" : undefined}
                >
                  <dt>{label}</dt>
                  <dd>{loading ? "—" : (value ?? "—")}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </section>
  );
}
