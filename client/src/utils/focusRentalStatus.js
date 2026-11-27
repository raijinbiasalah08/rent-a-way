// A keyboard-activated action can disappear on success or lose focus when disabled.
export default function focusRentalStatus(event, rowLeavesFilter) {
  if (event.detail !== 0) return;
  const button = event.currentTarget;
  const feedback = rowLeavesFilter
    ? button.closest("section")
    : button.closest('article, tr, [role="dialog"]')?.querySelector('[role="status"]');
  feedback?.focus({ preventScroll: true });
}
