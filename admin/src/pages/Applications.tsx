import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
  FileText,
  Eye,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Loader2,
  Download,
} from "lucide-react";

const API_URL = "/api/admin/application";
const ERROR_TIMEOUT_MS = 6000;
const SUCCESS_TIMEOUT_MS = 4000;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

interface Application {
  id: number;
  submitted_at: string | null;
  email: string;
  phone: string | null;
  title: string | null;
  full_name: string;
  institution: string | null;
  discipline: string | null;
  research_interests: string | null;
  current_research: string | null;
  orcid_id: string | null;
  membership_type: string | null;
  development_needs: string | null;
  collaboration_areas: string | null;
  heard_about: string | null;
  outreach_interests: string | null;
  created_at: string | null;
}

type SortKey = "name" | "date";
type SortDir = "asc" | "desc";

const formatDate = (date: string | null) => {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date: string | null) => {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getTime = (a: Application) => {
  const t = new Date(a.submitted_at || a.created_at || 0).getTime();
  return isNaN(t) ? 0 : t;
};

// Builds [1, "...", 4, 5, 6, "...", 20]
const getPageNumbers = (current: number, total: number): (number | "...")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "...")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("...");
  pages.push(total);
  return pages;
};

/* ---------------- CSV export helpers ---------------- */

const pad = (n: number) => String(n).padStart(2, "0");

const toDateStamp = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Sortable "2026-12-10 14:05" format so dates behave in Excel/Sheets
const toCsvDate = (date: string | null) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return `${toDateStamp(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const escapeCsv = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) return "";
  let s = String(value);
  // Applicant input could start with =, +, -, @ and run as a spreadsheet formula.
  // Neutralise it, but leave phone-number-looking values (+234 801...) alone.
  if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s()-]+$/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) {
    s = `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

// Excel turns "+2348023663421" into 2.34802E+12 and "0805..." into "805...".
// Writing it as ="08059622159" makes Excel keep it as text, exactly as typed.
// Only applied to plain digit-ish values (no quotes possible, so it's safe);
// anything else (e.g. an ORCID URL) goes through normal escaping.
const asExcelText = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) return "";
  const s = String(value).trim();
  if (s === "") return "";
  if (!/^[+\d][\d\s()\-./xX]*$/.test(s)) return escapeCsv(s);
  return `"=""${s}"""`;
};

const CSV_COLUMNS: {
  header: string;
  get: (a: Application) => string | number | null;
  text?: boolean; // keep exactly as typed in Excel (phones, IDs)
}[] = [
  { header: "ID", get: (a) => a.id },
  { header: "Submitted", get: (a) => toCsvDate(a.submitted_at || a.created_at) },
  { header: "Title", get: (a) => a.title },
  { header: "Full Name", get: (a) => a.full_name },
  { header: "Email", get: (a) => a.email },
  { header: "Phone", get: (a) => a.phone, text: true },
  { header: "Institution", get: (a) => a.institution },
  { header: "Discipline", get: (a) => a.discipline },
  { header: "Membership Type", get: (a) => a.membership_type },
  { header: "ORCID ID", get: (a) => a.orcid_id, text: true },
  { header: "Research Interests", get: (a) => a.research_interests },
  { header: "Current Research", get: (a) => a.current_research },
  { header: "Development Needs", get: (a) => a.development_needs },
  { header: "Collaboration Areas", get: (a) => a.collaboration_areas },
  { header: "Outreach Interests", get: (a) => a.outreach_interests },
  { header: "Heard About Us", get: (a) => a.heard_about },
  { header: "Created At", get: (a) => toCsvDate(a.created_at) },
];

const buildCsv = (rows: Application[]) => {
  const header = CSV_COLUMNS.map((c) => escapeCsv(c.header)).join(",");
  const lines = rows.map((row) =>
    CSV_COLUMNS.map((c) =>
      c.text ? asExcelText(c.get(row)) : escapeCsv(c.get(row))
    ).join(",")
  );
  return [header, ...lines].join("\r\n");
};

const downloadCsv = (csv: string, filename: string) => {
  // BOM so Excel reads UTF-8 properly (names with accents, etc.)
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

/* ---------------------------------------------------- */

function DetailField({
  label,
  value,
  full = false,
}: {
  label: string;
  value: string | null | undefined;
  full?: boolean;
}) {
  return (
    <div className={full ? "col-span-full" : ""}>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="text-sm text-gray-900 whitespace-pre-wrap break-words">
        {value && value.trim() !== "" ? value : "—"}
      </p>
    </div>
  );
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
  className = "",
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  className?: string;
}) {
  return (
    <th className={`px-4 py-3 text-left ${className}`}>
      <button
        onClick={onClick}
        className={`flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition-colors ${
          active ? "text-[#95111c]" : "text-gray-500 hover:text-gray-800"
        }`}
      >
        {label}
        {active &&
          (dir === "asc" ? (
            <ArrowUp className="w-3 h-3" />
          ) : (
            <ArrowDown className="w-3 h-3" />
          ))}
      </button>
    </th>
  );
}

export default function Applications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState<Application | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Application | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  // Auto-dismiss the error after a few seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), ERROR_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [error]);

  // Auto-dismiss the success message
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), SUCCESS_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [success]);

  // Escape closes the delete dialog first, otherwise the details modal
  useEffect(() => {
    if (!selected && !deleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deleteTarget) {
        if (!deleting) setDeleteTarget(null);
      } else {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, deleteTarget, deleting]);

  // Back to page 1 whenever the list changes shape
  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, sortKey, sortDir, pageSize]);

  const fetchApplications = async () => {
    try {
      const response = await axios.get(API_URL);
      if (response.data.success) {
        setApplications(response.data.data);
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to fetch applications");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    setError("");

    try {
      const response = await axios.delete(`${API_URL}/delete/${target.id}`);
      if (response.data.success) {
        setApplications((prev) => prev.filter((a) => a.id !== target.id));
        if (selected?.id === target.id) setSelected(null);
        setDeleteTarget(null);
        setSuccess(`Deleted application from ${target.full_name}`);
      } else {
        setError(response.data.message || "Failed to delete application");
        setDeleteTarget(null);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to delete application");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const membershipTypes = useMemo(() => {
    const set = new Set<string>();
    applications.forEach((a) => {
      if (a.membership_type?.trim()) set.add(a.membership_type.trim());
    });
    return Array.from(set).sort();
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = applications.filter((a) => {
      if (typeFilter !== "all" && (a.membership_type?.trim() || "") !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return [a.full_name, a.email, a.institution, a.discipline, a.membership_type]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(q));
    });

    const sorted = [...list].sort((a, b) => {
      const cmp =
        sortKey === "name"
          ? (a.full_name || "").localeCompare(b.full_name || "")
          : getTime(a) - getTime(b);
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [applications, search, typeFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(startIndex, startIndex + pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const hasFilters = search.trim() !== "" || typeFilter !== "all";

  // Exports whatever the table currently shows (search + filter + sort), all pages
  const handleExport = () => {
    if (filtered.length === 0) return;
    try {
      const filename = `membership-applications${hasFilters ? "-filtered" : ""}-${toDateStamp(
        new Date()
      )}.csv`;
      downloadCsv(buildCsv(filtered), filename);
      setSuccess(
        `Exported ${filtered.length} application${filtered.length === 1 ? "" : "s"} to CSV`
      );
    } catch (err) {
      console.error(err);
      setError("Failed to export applications");
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Header: title on the left, export on the right */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Membership Applications</h2>
          <p className="text-gray-600 mt-1">
            {loading
              ? "Loading applications..."
              : hasFilters
              ? `${filtered.length} of ${applications.length} application${
                  applications.length === 1 ? "" : "s"
                }`
              : `${applications.length} total application${
                  applications.length === 1 ? "" : "s"
                }`}
          </p>
        </div>

        <button
          onClick={handleExport}
          disabled={loading || filtered.length === 0}
          title={
            hasFilters
              ? "Export the filtered applications as CSV"
              : "Export all applications as CSV"
          }
          className="self-start sm:self-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#95111c] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#7a0e17] focus:outline-none focus:ring-2 focus:ring-[#95111c] focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          {hasFilters ? `Export ${filtered.length}` : "Export CSV"}
        </button>
      </div>

      {/* Dismissible success */}
      {success && (
        <div
          role="status"
          className="bg-green-50 p-4 border border-green-200 rounded-xl text-green-700 font-semibold flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{success}</span>
          </div>
          <button
            onClick={() => setSuccess("")}
            className="p-1 rounded-lg text-green-500 hover:text-green-700 hover:bg-green-100 transition-colors"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Dismissible error */}
      {error && (
        <div
          role="alert"
          className="bg-red-50 p-4 border border-red-200 rounded-xl text-red-700 font-semibold flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError("")}
            className="p-1 rounded-lg text-red-400 hover:text-red-700 hover:bg-red-100 transition-colors"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, institution..."
            className="w-full rounded-xl border border-gray-300 bg-white pl-9 pr-9 py-2 text-sm focus:ring-2 focus:ring-[#95111c] focus:border-transparent outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm focus:ring-2 focus:ring-[#95111c] focus:border-transparent outline-none sm:max-w-[220px]"
        >
          <option value="all">All membership types</option>
          {membershipTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#95111c]"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900">No Applications Found</h3>
            <p className="text-gray-500 mt-1">
              {hasFilters ? "Nothing matches your search or filter." : "No one has applied yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-12">
                    #
                  </th>
                  <SortHeader
                    label="Name"
                    active={sortKey === "name"}
                    dir={sortDir}
                    onClick={() => toggleSort("name")}
                  />
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    Institution
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    Type
                  </th>
                  <SortHeader
                    label="Submitted"
                    active={sortKey === "date"}
                    dir={sortDir}
                    onClick={() => toggleSort("date")}
                    className="hidden sm:table-cell"
                  />
                  <th className="px-4 py-3 w-40"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageItems.map((app, i) => (
                  <tr
                    key={app.id}
                    onClick={() => setSelected(app)}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {startIndex + i + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">
                        {app.title ? `${app.title} ` : ""}
                        {app.full_name}
                      </p>
                      {/* Email shown under the name on small screens */}
                      <p className="text-xs text-gray-500 md:hidden truncate max-w-[200px]">
                        {app.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">
                      <span className="block truncate max-w-[240px]">{app.email}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden lg:table-cell">
                      <span className="block truncate max-w-[240px]">
                        {app.institution || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      {app.membership_type ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-[#95111c] whitespace-nowrap">
                          {app.membership_type}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap hidden sm:table-cell">
                      {formatDate(app.submitted_at || app.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(app);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-gray-600 hover:text-[#95111c] hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(app);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-gray-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        aria-label={`Delete application from ${app.full_name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {!loading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span>
                Showing{" "}
                <span className="font-semibold text-gray-900">{startIndex + 1}</span>–
                <span className="font-semibold text-gray-900">
                  {Math.min(startIndex + pageSize, filtered.length)}
                </span>{" "}
                of <span className="font-semibold text-gray-900">{filtered.length}</span>
              </span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-[#95111c]"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} / page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-lg text-gray-600 hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {getPageNumbers(currentPage, totalPages).map((p, i) =>
                p === "..." ? (
                  <span key={`dots-${i}`} className="px-2 text-gray-400 text-sm">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`min-w-[2rem] h-8 px-2 rounded-lg text-sm font-bold transition-colors ${
                      p === currentPage
                        ? "bg-[#95111c] text-white"
                        : "text-gray-600 hover:bg-white"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg text-gray-600 hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {selected.title ? `${selected.title} ` : ""}
                  {selected.full_name}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Submitted {formatDateTime(selected.submitted_at || selected.created_at)}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                <DetailField label="Email" value={selected.email} />
                <DetailField label="Phone" value={selected.phone} />
                <DetailField label="Institution" value={selected.institution} />
                <DetailField label="Discipline" value={selected.discipline} />
                <DetailField label="ORCID ID" value={selected.orcid_id} />
                <DetailField label="Membership Type" value={selected.membership_type} />
                <DetailField
                  label="Research Interests"
                  value={selected.research_interests}
                  full
                />
                <DetailField
                  label="Current Research"
                  value={selected.current_research}
                  full
                />
                <DetailField
                  label="Development Needs"
                  value={selected.development_needs}
                  full
                />
                <DetailField
                  label="Collaboration Areas"
                  value={selected.collaboration_areas}
                  full
                />
                <DetailField
                  label="Outreach Interests"
                  value={selected.outreach_interests}
                  full
                />
                <DetailField label="Heard About Us" value={selected.heard_about} />
                <DetailField label="Created At" value={formatDateTime(selected.created_at)} />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between shrink-0">
              <button
                onClick={() => setDeleteTarget(selected)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-all"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
              <button
                onClick={() => setSelected(null)}
                className="px-4 py-2 text-sm font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Delete application?</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    You're about to permanently delete the application from{" "}
                    <span className="font-semibold text-gray-900">
                      {deleteTarget.full_name}
                    </span>
                    . This can't be undone.
                  </p>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}