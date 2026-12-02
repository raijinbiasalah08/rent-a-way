import { useCallback, useEffect, useState } from "react";
import { getSummary } from "../api/admin";

// Counts for the admin list pages' summary cards and filter chips.
export default function useAdminSummary(section) {
  const [summary, setSummary] = useState(null);
  const load = useCallback(() => {
    getSummary()
      .then((res) => setSummary(res.data?.data?.[section] || {}))
      .catch(() => setSummary({}));
  }, [section]);
  useEffect(load, [load]);
  return { counts: summary, reload: load };
}
