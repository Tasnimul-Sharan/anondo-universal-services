import Link from "next/link";
import {
  FiArrowDown,
  FiArrowUp,
  FiCopy,
  FiEdit2,
  FiExternalLink,
  FiEye,
  FiRotateCcw,
  FiStar,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import { StatusBadge } from "./DashboardOverview";
import { formatJobDate } from "@/lib/recruitment/job-details.mjs";

export default function RecordsTable({
  items,
  view,
  onEdit,
  onDuplicate,
  onDelete,
  onRestore,
  onReview,
  onApplications,
  busy,
  onMove,
  moving,
  offset = 0,
  total = 0,
  filtered = false,
}) {
  const isApplications = view === "applications";
  const isTrash = view === "trash";

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs">
        <p className="text-base font-semibold text-slate-700">
          {isApplications
            ? "No matching applications found."
            : isTrash
            ? "Trash is empty."
            : "No job positions match your current filters."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3.5">
                {isApplications ? "Candidate" : "Position"}
              </th>
              <th className="hidden px-4 py-3.5 md:table-cell">
                {isApplications ? "Applied Role" : "Location & Workplace"}
              </th>
              {!isApplications && (
                <th className="px-4 py-3.5">Applicants</th>
              )}
              <th className="px-4 py-3.5">Status</th>
              <th className="hidden px-4 py-3.5 lg:table-cell">
                {isApplications ? "Submitted" : "Deadline"}
              </th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {items.map((item, index) => (
              <tr key={item.id} className="transition hover:bg-slate-50/70">
                <td className="px-5 py-4">
                  {isApplications ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => onReview(item.id)}
                        className="font-bold text-slate-900 hover:text-secondary"
                      >
                        {item.full_name}
                      </button>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.email} · {item.phone}
                      </p>
                      {item.rating && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-700">
                          <FiStar className="h-3 w-3 fill-amber-400" /> {item.rating}/5
                        </span>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-1.5">
                        {item.featured && (
                          <FiStar
                            title="Featured position"
                            className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                          />
                        )}
                        <span className="font-bold text-slate-900">{item.title}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.department} · {item.type}
                        {item.vacancy != null ? ` · Vacancy: ${item.vacancy}` : ""}
                      </p>
                    </div>
                  )}
                </td>

                <td className="hidden px-4 py-4 text-xs text-slate-600 md:table-cell">
                  {isApplications ? (
                    <div>
                      <p className="font-semibold text-slate-800">{item.job_title}</p>
                      <p className="text-slate-500">{item.job_department}</p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium text-slate-800">{item.location}</p>
                      {item.workplace && (
                        <p className="text-slate-500">{item.workplace}</p>
                      )}
                    </div>
                  )}
                </td>

                {!isApplications && (
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => onApplications(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-secondary hover:bg-white hover:text-secondary"
                    >
                      <FiUsers className="h-3.5 w-3.5" />
                      {item.application_count ?? 0}
                      {item.new_application_count > 0 && (
                        <span className="rounded-full bg-secondary px-1.5 py-0.2 text-[10px] font-bold text-white">
                          +{item.new_application_count}
                        </span>
                      )}
                    </button>
                  </td>
                )}

                <td className="px-4 py-4">
                  <StatusBadge value={item.status} />
                </td>

                <td className="hidden px-4 py-4 text-xs text-slate-600 lg:table-cell">
                  {isApplications
                    ? new Date(item.created_at).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : item.deadline
                    ? formatJobDate(item.deadline)
                    : "Open until filled"}
                </td>

                <td className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {isApplications ? (
                      <button
                        type="button"
                        onClick={() => onReview(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-secondary transition hover:border-secondary hover:bg-secondary hover:text-white"
                      >
                        <FiEye className="h-3.5 w-3.5" /> Review
                      </button>
                    ) : isTrash ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRestore(item)}
                          title="Restore as draft"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <FiRotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDelete(item)}
                          title="Permanently delete"
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <FiTrash2 className="h-3.5 w-3.5" /> Purge
                        </button>
                      </>
                    ) : (
                      <>
                        {onMove &&
                          ["up", "down"].map((direction) => {
                            const delta = direction === "up" ? -1 : 1;
                            const destination = offset + index + delta;
                            const label = `Move ${item.title} ${direction}`;
                            return (
                              <button
                                key={direction}
                                type="button"
                                disabled={
                                  busy ||
                                  moving ||
                                  filtered ||
                                  destination < 0 ||
                                  destination >= total
                                }
                                title={
                                  filtered
                                    ? "Clear search & status filter to reorder positions"
                                    : label
                                }
                                aria-label={label}
                                onClick={() =>
                                  onMove(item, direction, items[index + delta]?.id)
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                {direction === "up" ? (
                                  <FiArrowUp className="h-3.5 w-3.5" />
                                ) : (
                                  <FiArrowDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            );
                          })}

                        {item.status === "published" && (
                          <Link
                            href={`/career-opportunities/${item.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View live circular"
                            aria-label={`View live circular for ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-secondary hover:text-secondary"
                          >
                            <FiExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}

                        {onDuplicate && (
                          <button
                            type="button"
                            onClick={() => onDuplicate(item)}
                            title="Duplicate as draft"
                            aria-label={`Duplicate ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <FiCopy className="h-3.5 w-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          title="Edit position"
                          aria-label={`Edit ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-secondary hover:text-secondary"
                        >
                          <FiEdit2 className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          title="Move to Trash"
                          aria-label={`Delete ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-red-600 transition hover:border-red-200 hover:bg-red-50"
                        >
                          <FiTrash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
