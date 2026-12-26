"use client";
import { EVENT_CATEGORIES } from "@/lib/constants";
import { btnSecondary, inputClass } from "@/lib/ui";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { resetFilters, setCategory, setMaxPrice, setOnlyAvailable, setSearch } from "@/store/filtersSlice";

export default function EventFilters() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.filters);

  return (
    <div className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
      <input
        className={`${inputClass} lg:col-span-2`}
        placeholder="Search title or location"
        value={filters.search}
        onChange={(e) => dispatch(setSearch(e.target.value))}
        aria-label="Search events"
      />
      <select
        className={inputClass}
        value={filters.category}
        onChange={(e) => dispatch(setCategory(e.target.value))}
        aria-label="Category"
      >
        <option value="">All categories</option>
        {EVENT_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input
        className={inputClass}
        type="number"
        min={0}
        placeholder="Max price (₹)"
        value={filters.maxPrice ?? ""}
        onChange={(e) => dispatch(setMaxPrice(e.target.value === "" ? null : Number(e.target.value)))}
        aria-label="Maximum price"
      />
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={filters.onlyAvailable}
            onChange={(e) => dispatch(setOnlyAvailable(e.target.checked))}
          />
          Hide sold out
        </label>
        <button className={btnSecondary} onClick={() => dispatch(resetFilters())}>
          Reset
        </button>
      </div>
    </div>
  );
}
