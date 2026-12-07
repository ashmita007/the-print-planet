"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

interface PaginationProps {
  page: number;
  pageSize: number;
  count: number;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  sizes?: number[];
  /** What the rows are, for the "Showing 1-25 of 300 schools" line. */
  noun?: string;
}

/** Shared owner-panel pager: range text, page size, and first/previous/next/last buttons. */
export default function Pagination({ page, pageSize, count, onPage, onPageSize, sizes = [25, 50, 100], noun = "items" }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const from = count ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, count);
  const btn = "p-1.5 rounded-md border border-[#DFE6EE] bg-white hover:bg-[#EDF1F6] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer";

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#DFE6EE] text-xs text-[#353C45]">
      <span className="tabular-nums">
        Showing {from}-{to} of {count} {noun}
      </span>
      <div className="flex items-center gap-3">
        {onPageSize && (
          <label className="flex items-center gap-1.5">
            <span>Rows</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSize(Number(e.target.value))}
              className="bg-[#EDF1F6] border border-[#DFE6EE] rounded-md px-2 py-1 outline-none cursor-pointer"
            >
              {sizes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-center gap-1">
          <button type="button" className={btn} onClick={() => onPage(1)} disabled={page <= 1} aria-label="First page"><ChevronsLeft className="w-3.5 h-3.5" /></button>
          <button type="button" className={btn} onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft className="w-3.5 h-3.5" /></button>
          <span className="px-2 tabular-nums">Page {page} of {pages}</span>
          <button type="button" className={btn} onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page"><ChevronRight className="w-3.5 h-3.5" /></button>
          <button type="button" className={btn} onClick={() => onPage(pages)} disabled={page >= pages} aria-label="Last page"><ChevronsRight className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </nav>
  );
}
