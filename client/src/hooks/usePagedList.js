import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import toast from "react-hot-toast";

export const PAGE_SIZES = [10, 25, 50];
const toPage = (value) => Math.max(1, parseInt(value, 10) || 1);
const toSize = (value) =>
  PAGE_SIZES.includes(Number(value)) ? Number(value) : PAGE_SIZES[0];

// Loads one page of an admin list. The page and page size live in the URL
// (?page=2&size=25) so refresh, back/forward, and shared links keep them.
export default function usePagedList(url, filters = {}) {
  const [params, setParams] = useSearchParams();
  const page = toPage(params.get("page"));
  const pageSize = toSize(params.get("size"));
  const [data, setData] = useState([]),
    [loading, setLoading] = useState(true),
    [totalPages, setTotalPages] = useState(1),
    [total, setTotal] = useState(0),
    [revision, setRevision] = useState(0),
    [error, setError] = useState(null);
  const filterKey = JSON.stringify(filters);
  const [settledFilterKey, setSettledFilterKey] = useState(filterKey);

  const updateParams = (changes) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value == null || value === 1 || value === PAGE_SIZES[0])
            next.delete(key);
          else next.set(key, String(value));
        }
        return next;
      },
      { replace: true },
    );
  const setPage = (value) => updateParams({ page: toPage(value) });
  const setPageSize = (value) => updateParams({ size: toSize(value), page: 1 });

  useEffect(() => {
    const timeout = window.setTimeout(() => setSettledFilterKey(filterKey), 250);
    return () => window.clearTimeout(timeout);
  }, [filterKey]);

  // A new search or filter starts again from page 1, but the page from the URL
  // is kept on first load.
  const previousFilter = useRef(filterKey);
  useEffect(() => {
    if (previousFilter.current === filterKey) return;
    previousFilter.current = filterKey;
    setPage(1);
  }, [filterKey]);

  useEffect(() => {
    if (filterKey !== settledFilterKey) return undefined;

    let current = true;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .get(url, {
        params: { ...JSON.parse(settledFilterKey), page, limit: pageSize },
        signal: controller.signal,
      })
      .then((result) => {
        if (!current) return;
        const pages = Math.max(1, result.data.pagination.totalPages);
        // A page past the end (e.g. after deleting the last row) jumps back.
        if (page > pages) {
          setPage(pages);
          return;
        }
        setData(result.data.data);
        setTotalPages(pages);
        setTotal(Number(result.data.pagination.total) || 0);
        setLoading(false);
      })
      .catch((error) => {
        if (current && error.code !== "ERR_CANCELED") {
          setError(error);
          setLoading(false);
          toast.error(
            error.response?.data?.message || "Could not load records.",
          );
        }
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, [url, filterKey, settledFilterKey, page, pageSize, revision]);

  return {
    data,
    loading,
    error,
    page,
    setPage,
    pageSize,
    setPageSize,
    total,
    totalPages,
    reload: () => setRevision((value) => value + 1),
  };
}
