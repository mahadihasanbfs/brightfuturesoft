import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, ArrowRight, Bug, Calendar, CheckCircle2, ChevronDown, ChevronRight, FileText, Sparkles, Clock, MessageSquare, MoreHorizontal, Plus, Trash2, X, User } from "lucide-react";
import { base_url } from "../../../layout/Title";
import uploadImage from "../../../Hook/ImageUpload";
import TaskDetailsModal from "./TaskDetailsModal";
import NewTaskForm from "./NewTaskForm";

function Modal({ open, onClose, children, small = false }) {
      if (!open) return null;

      return (
            <div className="fixed inset-0 z-50 text-white">
                  <div
                        className="dm-overlay absolute inset-0 bg-black/70 backdrop-blur-md"
                        onClick={onClose}
                  />
                  <div className="dm-wrap pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                        <div className={`dm-panel pointer-events-auto w-full ${small ? "max-w-md" : "max-w-6xl"} rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 shadow-2xl overflow-hidden border border-slate-800/50 max-h-[90vh] overflow-y-auto`}>
                              {children}
                        </div>
                  </div>
            </div>
      );
}

function computeNewOrder({ beforeOrder, afterOrder }) {
      if (typeof beforeOrder === "number" && typeof afterOrder === "number") {
            return (beforeOrder + afterOrder) / 2;
      }
      if (typeof afterOrder === "number") return afterOrder - 1000;
      if (typeof beforeOrder === "number") return beforeOrder + 1000;
      return Date.now();
}

function sanitizeTextFromHtml(html) {
      return String(html || "").replace(/<[^>]*>/g, "");
}

function IconChevronDown() {
      return (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="text-slate-400" aria-hidden="true">
                  <path d="M3.22 5.97a.75.75 0 0 1 1.06 0L8 9.69l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L3.22 7.03a.75.75 0 0 1 0-1.06Z" />
            </svg>
      );
}

function IconX() {
      return (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-slate-400" aria-hidden="true">
                  <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 1 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
            </svg>
      );
}

function PriorityBadge({ priority }) {
      const config = {
            low: { label: "Low", color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20", icon: Clock },
            medium: { label: "Medium", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: AlertCircle },
            high: { label: "High", color: "bg-orange-500/10 text-orange-400 border-orange-500/20", icon: AlertCircle },
            critical: { label: "Critical", color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: AlertCircle },
      };

      const p = config[priority.toLowerCase()] || config.medium;
      const Icon = p.icon;

      return (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${p.color}`}>
                  <Icon size={12} />
                  {p.label}
            </span>
      );
}

function TaskManagement() {
      const [draggedId, setDraggedId] = useState(null);
      const [dragOverColumn, setDragOverColumn] = useState(null);
      const [dropTarget, setDropTarget] = useState({ columnId: null, beforeId: null });

      const [addModalOpen, setAddModalOpen] = useState(false);
      const [addColumnId, setAddColumnId] = useState(null);
      const [addStep, setAddStep] = useState(1);
      const [issueType, setIssueType] = useState(null);
      const [newDescription, setNewDescription] = useState("");
      const [deadline, setDeadline] = useState("");
      const [selectedAssignees, setSelectedAssignees] = useState([]);
      const [selectedLabels, setSelectedLabels] = useState([]);


      const [labelSearch, setLabelSearch] = useState("");
      const [customLabels, setCustomLabels] = useState([]);
      const [imageFiles, setImageFiles] = useState([]);
      const [createMore, setCreateMore] = useState(false);
      const [saving, setSaving] = useState(false);

      const [viewModalOpen, setViewModalOpen] = useState(false);
      const [selectedTask, setSelectedTask] = useState(null);
      const [scope, setScope] = useState("all"); // admins start on the whole team; the server limits everyone else to their own tasks
      const [search, setSearch] = useState("");
      const [priorityFilter, setPriorityFilter] = useState("all");
      const [assigneeFilter, setAssigneeFilter] = useState("all");
      const [colLimit, setColLimit] = useState({}); // cards shown per column; the rest load on request
      const PAGE = 25;

      const COLUMNS = useMemo(
            () => [
                  { id: "backlog", label: "Backlog", color: "slate", icon: "📋" },
                  { id: "ready", label: "Ready", color: "cyan", icon: "🎯" },
                  { id: "in_progress", label: "In Progress", color: "amber", icon: "⚡" },
                  { id: "in_review", label: "In Review", color: "orange", icon: "👀" },
                  { id: "done", label: "Done", color: "emerald", icon: "✓" },
            ],
            []
      );

     const { data: teamMembers = [] } = useQuery({
  queryKey: ["all_users"],
  queryFn: async () => {
    const res = await fetch(`${base_url}/auth/all`, {
      headers: {
        "content-type": "application/json",
        author: "bright_future_soft",
      },
    })
    const { data } = await res.json()
      return data
  .filter(user => user.slot != null)
  .sort((a, b) => {
    if (a.slot === b.slot) {
      return a.name.localeCompare(b.name) // duplicate hole name diye sort
    }
    return Number(a.slot) - Number(b.slot)
  })
  },
})

      const TEAM_MEMBERS = useMemo(() => {
            return (teamMembers || []).map((u, idx) => ({
                  id: u?.id || u?._id || u?.username || u?.email || `user-${idx}`,
                  name: u?.name || u?.fullName || u?.username || u?.email || "Unknown",
                  avatar: u?.image || u?.photoURL || "",
                  email: u?.email || "",
            }));
      }, [teamMembers]);

      const PRIORITIES = useMemo(
            () => [
                  { id: "low", label: "Low", color: "bg-cyan-900/30 border-cyan-700/50 text-cyan-300" },
                  { id: "medium", label: "Medium", color: "bg-amber-900/30 border-amber-700/50 text-amber-300" },
                  { id: "high", label: "High", color: "bg-orange-900/30 border-orange-700/50 text-orange-300" },
                  { id: "critical", label: "Critical", color: "bg-rose-900/30 border-rose-700/50 text-rose-300" },
            ],
            []
      );

      const [priority, setPriority] = useState("medium");

      const DEFAULT_LABELS = useMemo(
            () => [
                  { id: "ui", name: "ui" },
                  { id: "backend", name: "backend" },
                  { id: "bug", name: "bug" },
                  { id: "enhancement", name: "enhancement" },
            ],
            []
      );

      const ALL_LABELS = useMemo(() => {
            const map = new Map();
            for (const l of [...DEFAULT_LABELS, ...customLabels]) {
                  map.set(l.id, l);
            }
            return Array.from(map.values());
      }, [DEFAULT_LABELS, customLabels]);

      const createLabelFromSearch = () => {
            const name = labelSearch.trim();
            if (!name) return;
            const id = name.toLowerCase().replace(/\s+/g, "_");
            const exists = ALL_LABELS.some((l) => l.id === id || String(l.name).toLowerCase() === name.toLowerCase());
            if (exists) return;
            const newLabel = { id, name };
            setCustomLabels((prev) => [...prev, newLabel]);
            setSelectedLabels((prev) => (prev.includes(id) ? prev : [...prev, id]));
            setLabelSearch("");
      };

      const { data: tasksResp, refetch, isLoading } = useQuery({
            queryKey: ["tasks", scope],
            queryFn: async () => {
                  const res = await fetch(`${base_url}/task/get-task?scope=${scope}`, {
                        method: "GET",
                        headers: { "content-type": "application/json", author: "bright_future_soft" },
                  });
                  const data = await res.json();
                  return { data: data.data || [], meta: data.meta || {} };
            },
      });
      const getTasks = tasksResp?.data;
      const meta = tasksResp?.meta || {};
      const isAdmin = Boolean(meta.is_admin);

      const tasks = useMemo(() => {
            return (getTasks || []).map((t, index) => ({
                  id: t?.id ?? t?._id ?? `temp-${index}`,
                  title: t?.title ?? "",
                  description: t?.description ?? "",
                  column: String(t?.column ?? "backlog").toLowerCase(),
                  type: t?.type ?? "blank",
                  assignees: t?.assignees ?? [],
                  labels: t?.labels ?? [],
                  deadline: t?.deadline ?? "",
                  priority: t?.priority ?? t?.level ?? "medium",
                  images: t?.images ?? t?.attachments ?? [],
                  order: typeof t?.order === "number" ? t.order : index * 1000,
                  create_at: t?.create_at ?? "",
                  comment: t?.comment ?? [],
                  history: t?.history ?? [],
                  created_by: t?.created_by ?? null,
                  can_edit: Boolean(t?.can_edit),
                  can_delete: Boolean(t?.can_delete),
                  can_move: t?.can_move !== false,
            }));
      }, [getTasks]);

      const tasksByColumn = useMemo(() => {
            const map = {};
            for (const c of COLUMNS) map[c.id] = [];
            const q = search.trim().toLowerCase();
            const visible = tasks.filter((t) =>
                  (priorityFilter === "all" || t.priority === priorityFilter) &&
                  (assigneeFilter === "all" || (t.assignees || []).map(String).includes(assigneeFilter)) &&
                  (!q || `${t.title} ${sanitizeTextFromHtml(t.description)} ${(t.labels || []).join(" ")}`.toLowerCase().includes(q))
            );
            for (const t of visible) {
                  if (!map[t.column]) map[t.column] = [];
                  map[t.column].push(t);
            }
            for (const colId of Object.keys(map)) {
                  map[colId].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            }
            return map;
      }, [tasks, COLUMNS, search, priorityFilter, assigneeFilter]);

      const closeAddModal = () => {
            setAddModalOpen(false);
            setAddColumnId(null);
            setAddStep(1);
            setIssueType(null);
            setNewDescription("");
            setDeadline("");
            setSelectedAssignees([]);
            setSelectedLabels([]);
            setLabelSearch("");
            setPriority("medium");
            setImageFiles([]);
            setCreateMore(false);
      };

      const openAddModal = (columnId) => {
            setAddColumnId(columnId);
            setAddModalOpen(true);
            setAddStep(1);
            setIssueType(null);
            setNewDescription("");
            setDeadline("");
            setSelectedAssignees([]);
            setSelectedLabels([]);
            setLabelSearch("");
            setPriority("medium");
            setImageFiles([]);
            setCreateMore(false);
      };

      const goToStep2WithTemplate = (type) => {
            setIssueType(type);
            setAddStep(2);
      };

      const toggleAssignee = (id) => {
            setSelectedAssignees((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
      };

      const toggleLabel = (id) => {
            setSelectedLabels((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
      };

      const handleImagesPick = (e) => {
            const files = Array.from(e.target.files || []);
            if (!files.length) return;

            setImageFiles((prev) => [...prev, ...files]);
            e.target.value = "";
      };

      const addTask = async (e) => {
            e.preventDefault();
            const form = e.target;
            const title = (form.title?.value || "").trim();
            // Typed as plain text, stored as HTML like before.
            const text = newDescription.trim().replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
            const description = text && `<p>${text.replace(/\n/g, "<br>")}</p>`;

            if (!title) return;

            try {
                  setSaving(true);
                  const colTasks = tasksByColumn[String(addColumnId).toLowerCase()] || [];
                  const last = colTasks[colTasks.length - 1];
                  const order = computeNewOrder({
                        beforeOrder: typeof last?.order === "number" ? last.order : undefined,
                        afterOrder: undefined,
                  });

                  let uploadedImageUrls = [];

                  if (imageFiles.length) {
                        const uploadPromises = imageFiles.map((file) =>
                              uploadImage(file)
                        );

                        uploadedImageUrls = await Promise.all(uploadPromises);
                  }

                  const res = await fetch(`${base_url}/task/add-task`, {
                        method: "POST",
                        headers: { "content-type": "application/json", author: "bright_future_soft" },
                        body: JSON.stringify({
                              title,
                              column: addColumnId,
                              description,
                              type: issueType || "blank",
                              assignees: selectedAssignees,
                              labels: selectedLabels,
                              deadline,
                              priority,
                              images: uploadedImageUrls,
                              order,
                              comment: [],
                              create_at: new Date().getTime()
                        }),
                  });

                  const data = await res.json();

                  if (data?.success) {
                        refetch();
                        if (createMore) {
                              form.reset();
                              setNewDescription("");
                              setDeadline("");
                              setSelectedAssignees([]);
                              setSelectedLabels([]);
                              setLabelSearch("");
                              setPriority("medium");
                              setImageFiles([]);
                        } else {
                              closeAddModal();
                        }
                  } else {
                        console.error("Create failed:", data);
                  }
            } catch (error) {
                  console.error(error);
            } finally {
                  setSaving(false);
            }
      };

      const updateTask = async ({ taskId, columnId, order }) => {
            try {
                  await fetch(`${base_url}/task/update-task?id=${taskId}`, {
                        method: "PUT",
                        headers: { "content-type": "application/json", author: "bright_future_soft" },
                        body: JSON.stringify({ column: columnId, order }),
                  });
                  refetch();
            } catch (error) {
                  console.error(error);
            }
      };

      const handleDropOnColumn = async (e, columnId) => {
            e.preventDefault();
            if (!draggedId) return;
            const colId = String(columnId).toLowerCase();
            const colTasks = tasksByColumn[colId] || [];
            const last = colTasks[colTasks.length - 1];
            const newOrder = computeNewOrder({
                  beforeOrder: typeof last?.order === "number" ? last.order : undefined,
                  afterOrder: undefined,
            });
            await updateTask({ taskId: draggedId, columnId: colId, order: newOrder });
            setDraggedId(null);
            setDragOverColumn(null);
            setDropTarget({ columnId: null, beforeId: null });
      };

      const handleDropBeforeTask = async (e, columnId, beforeTaskId) => {
            e.preventDefault();
            e.stopPropagation();
            if (!draggedId) return;
            const colId = String(columnId).toLowerCase();
            const colTasks = tasksByColumn[colId] || [];
            const beforeIndex = colTasks.findIndex((t) => t.id === beforeTaskId);
            const afterTask = colTasks[beforeIndex];
            const prevTask = beforeIndex > 0 ? colTasks[beforeIndex - 1] : null;
            const newOrder = computeNewOrder({
                  beforeOrder: typeof prevTask?.order === "number" ? prevTask.order : undefined,
                  afterOrder: typeof afterTask?.order === "number" ? afterTask.order : undefined,
            });
            await updateTask({ taskId: draggedId, columnId: colId, order: newOrder });
            setDraggedId(null);
            setDragOverColumn(null);
            setDropTarget({ columnId: null, beforeId: null });
      };

      const openViewModal = (task) => {
            setSelectedTask(task);
            setViewModalOpen(true);
      };

      const closeViewModal = () => {
            setSelectedTask(null);
            setViewModalOpen(false);
      };

      // The open task always reflects the latest server data (new comments, history, status).
      const liveSelected = selectedTask ? tasks.find((t) => t.id === selectedTask.id) : null;

      if (isLoading) {
            return (
                  <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
                        <div className="text-slate-400 text-lg font-medium">Loading tasks...</div>
                  </div>
            );
      }

      const COL_COLOR = { backlog: "#94A3B8", ready: "#22D3EE", in_progress: "#FBBF24", in_review: "#FB923C", done: "#34D399" };
      const memberOf = (id) => TEAM_MEMBERS.find((m) => String(m.id) === String(id));
      const initialsOf = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
      const dueState = (t) => {
            if (!t.deadline || t.column === "done") return "";
            const days = (new Date(t.deadline).getTime() - Date.now()) / 86400000;
            return days < 0 ? "late" : days <= 2 ? "soon" : "";
      };
      const openCount = tasks.filter((t) => t.column !== "done").length;
      const lateCount = tasks.filter((t) => dueState(t) === "late").length;
      const doneCount = tasks.length - openCount;

      return (
            <>
                  <div className="tk-page flex h-full min-h-[560px] flex-col p-4 sm:p-6 lg:p-8">
                        {/* header */}
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                              <div>
                                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{isAdmin && scope === "all" ? "Team tasks" : "My tasks"}</h1>
                                    <p className="tk-body mt-1 text-sm">{isAdmin && scope === "all" ? "Every task across the team" : "Assigned to you, or assigned by you"}</p>
                                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                                          <span className="tk-chip">{openCount} open</span>
                                          {lateCount > 0 && <span className="tk-due tk-due-late">{lateCount} overdue</span>}
                                          <span className="tk-chip">{doneCount} done</span>
                                    </div>
                              </div>
                              {isAdmin && (
                                    <div className="tk-seg flex" role="group" aria-label="Task scope">
                                          {[["mine", "My tasks"], ["all", "Whole team"]].map(([key, name]) => (
                                                <button key={key} aria-pressed={scope === key} onClick={() => { setScope(key); setAssigneeFilter("all"); }} className="px-4 py-2 text-sm font-medium transition">{name}</button>
                                          ))}
                                    </div>
                              )}
                        </div>

                        {/* filters */}
                        <div className="mb-4 flex flex-wrap items-center gap-3">
                              <div className="relative min-w-[200px] flex-1">
                                    <svg className="tk-mute pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                                    <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" className="tk-field w-full py-2.5 pl-9 pr-3 text-sm" />
                              </div>
                              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority" className="tk-field px-3 py-2.5 text-sm">
                                    <option value="all">All priorities</option>
                                    {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                              </select>
                              {isAdmin && scope === "all" && (
                                    <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} aria-label="Filter by assignee" className="tk-field max-w-[200px] px-3 py-2.5 text-sm">
                                          <option value="all">All people</option>
                                          {TEAM_MEMBERS.map((m) => <option key={m.id} value={String(m.id)}>{m.name}</option>)}
                                    </select>
                              )}
                              {(search || priorityFilter !== "all" || assigneeFilter !== "all") && (
                                    <button onClick={() => { setSearch(""); setPriorityFilter("all"); setAssigneeFilter("all"); }} className="text-xs font-semibold text-blue-500 hover:underline">Clear filters</button>
                              )}
                        </div>

                        {/* board */}
                        <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-2">
                              {COLUMNS.map((column) => {
                                    const colId = String(column.id).toLowerCase();
                                    const columnTasks = tasksByColumn[colId] || [];
                                    const limit = colLimit[colId] || PAGE;
                                    return (
                                          <section
                                                key={column.id}
                                                aria-label={`${column.label}, ${columnTasks.length} tasks`}
                                                className={`tk-col flex min-h-0 w-[19rem] flex-shrink-0 flex-col rounded-2xl p-3 sm:w-[21rem] ${dragOverColumn === column.id ? "tk-col-over" : ""}`}
                                                onDragOver={(e) => { e.preventDefault(); setDragOverColumn(column.id); }}
                                                onDragLeave={() => setDragOverColumn(null)}
                                                onDrop={(e) => handleDropOnColumn(e, column.id)}
                                          >
                                                <header className="mb-3 flex items-center justify-between gap-2 px-1">
                                                      <div className="flex items-center gap-2">
                                                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: COL_COLOR[colId] || "#94A3B8" }} aria-hidden="true" />
                                                            <h2 className="text-sm font-bold">{column.label}</h2>
                                                            <span className="tk-chip">{columnTasks.length}</span>
                                                      </div>
                                                      <button onClick={() => openAddModal(column.id)} aria-label={`Add task to ${column.label}`} className="tk-icon-btn flex h-7 w-7 items-center justify-center"><Plus size={16} /></button>
                                                </header>

                                                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overflow-x-hidden pr-1">
                                                      {columnTasks.length === 0 && <p className="tk-mute rounded-xl border border-dashed p-4 text-center text-xs" style={{ borderColor: "var(--tk-col-line)" }}>No tasks here</p>}
                                                      {columnTasks.slice(0, limit).map((task) => {
                                                            const pr = PRIORITIES.find((p) => p.id === task.priority) || PRIORITIES[1];
                                                            const due = dueState(task);
                                                            return (
                                                                  <div key={task.id} className="relative min-w-0">
                                                                        <div
                                                                              onDragOver={(e) => { e.preventDefault(); setDropTarget({ columnId: colId, beforeId: task.id }); }}
                                                                              onDrop={(e) => handleDropBeforeTask(e, colId, task.id)}
                                                                              className={`h-1.5 rounded transition-colors ${dropTarget.columnId === colId && dropTarget.beforeId === task.id ? "bg-blue-500/50" : ""}`}
                                                                        />
                                                                        <article
                                                                              draggable={task.can_move}
                                                                              onDragStart={() => setDraggedId(task.id)}
                                                                              onDragEnd={() => { setDraggedId(null); setDragOverColumn(null); setDropTarget({ columnId: null, beforeId: null }); }}
                                                                              onClick={() => openViewModal(task)}
                                                                              onKeyDown={(e) => { if (e.key === "Enter") openViewModal(task); }}
                                                                              tabIndex={0}
                                                                              className={`tk-card tk-p-${pr.id} cursor-pointer rounded-xl p-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${draggedId === task.id ? "scale-95 opacity-40" : ""}`}
                                                                        >
                                                                              <div className="flex items-start justify-between gap-2">
                                                                                    <h3 className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug [overflow-wrap:anywhere] line-clamp-3">{task.title}</h3>
                                                                                    <span className={`tk-prio tk-prio-${pr.id}`}>{pr.label}</span>
                                                                              </div>
                                                                              {task.description ? <p className="tk-body mt-1.5 line-clamp-2 text-xs leading-relaxed">{sanitizeTextFromHtml(task.description)}</p> : null}

                                                                              {task.labels && task.labels.length > 0 && (
                                                                                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                                                                                          {task.labels.slice(0, 3).map((label, idx) => <span key={idx} className="tk-chip max-w-[8rem] truncate capitalize">{label}</span>)}
                                                                                          {task.labels.length > 3 && <span className="tk-chip">+{task.labels.length - 3}</span>}
                                                                                    </div>
                                                                              )}

                                                                              <div className="mt-3 flex items-center justify-between gap-2">
                                                                                    <div className="flex min-w-0 items-center">
                                                                                          {task.assignees && task.assignees.length > 0 ? (
                                                                                                <div className="flex">
                                                                                                      {task.assignees.slice(0, 3).map((a, idx) => {
                                                                                                            const m = memberOf(a);
                                                                                                            return <span key={idx} className="tk-avatar" title={m?.name || String(a)}>{m?.avatar ? <img src={m.avatar} alt="" className="h-full w-full object-cover" /> : initialsOf(m?.name)}</span>;
                                                                                                      })}
                                                                                                      {task.assignees.length > 3 && <span className="tk-avatar">+{task.assignees.length - 3}</span>}
                                                                                                </div>
                                                                                          ) : <span className="tk-mute text-xs">Unassigned</span>}
                                                                                    </div>
                                                                                    <div className="flex shrink-0 items-center gap-2.5">
                                                                                          {task.comment.length > 0 && <span className="tk-mute flex items-center gap-1 text-xs"><MessageSquare size={12} />{task.comment.length}</span>}
                                                                                          {task.deadline && (
                                                                                                <span className={`tk-due ${due === "late" ? "tk-due-late" : due === "soon" ? "tk-due-soon" : ""}`} title={due === "late" ? "Overdue" : due === "soon" ? "Due soon" : "Deadline"}>
                                                                                                      <Calendar size={11} />
                                                                                                      {new Date(task.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                                                                                                </span>
                                                                                          )}
                                                                                    </div>
                                                                              </div>
                                                                        </article>
                                                                  </div>
                                                            );
                                                      })}
                                                      {columnTasks.length > limit && (
                                                            <button onClick={() => setColLimit((p) => ({ ...p, [colId]: limit + PAGE }))} className="tk-add w-full py-2 text-xs font-semibold">
                                                                  Show {Math.min(PAGE, columnTasks.length - limit)} more ({columnTasks.length - limit} hidden)
                                                            </button>
                                                      )}
                                                </div>

                                                <button onClick={() => openAddModal(column.id)} className="tk-add mt-3 flex w-full items-center justify-center gap-2 py-2 text-sm font-medium">
                                                      <Plus size={15} />
                                                      Add task
                                                </button>
                                          </section>
                                    );
                              })}
                        </div>
                  </div>

                  <Modal open={addModalOpen} onClose={closeAddModal} small={addStep === 1}>
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
                              <div className="flex items-center gap-3 min-w-0">
                                    {addStep === 2 ? (
                                          <button
                                                type="button"
                                                onClick={() => setAddStep(1)}
                                                className="p-2 rounded-lg hover:bg-slate-800 border border-transparent hover:border-slate-700 transition-all"
                                                title="Back"
                                          >
                                                <ArrowLeft size={18} />
                                          </button>
                                    ) : null}
                                    <div className="min-w-0">
                                          <div className="text-base font-bold text-slate-100 truncate">
                                                New task
                                          </div>
                                    </div>
                              </div>
                              <button
                                    type="button"
                                    onClick={closeAddModal}
                                    className="p-2 rounded-lg hover:bg-slate-800 border border-transparent hover:border-slate-700 transition-all"
                                    aria-label="Close"
                              >
                                    <IconX />
                              </button>
                        </div>

                        <div className="p-6">
                              {addStep === 1 ? (
                                    <ul className="-mx-3 -my-3">
                                          {[
                                                { id: "bug", title: "Bug report", desc: "Something is broken", Icon: Bug, tint: "bg-rose-500/15 text-rose-400" },
                                                { id: "feature", title: "Feature request", desc: "An idea or improvement", Icon: Sparkles, tint: "bg-violet-500/15 text-violet-400" },
                                                { id: "blank", title: "Blank task", desc: "Start from scratch", Icon: FileText, tint: "bg-blue-500/15 text-blue-400" },
                                          ].map((t) => (
                                                <li key={t.id}>
                                                      <button type="button" onClick={() => goToStep2WithTemplate(t.id)} className="group flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left transition hover:bg-slate-500/10 active:bg-slate-500/20">
                                                            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${t.tint}`}><t.Icon size={20} aria-hidden="true" /></span>
                                                            <span className="min-w-0 flex-1">
                                                                  <span className="block font-semibold text-slate-100">{t.title}</span>
                                                                  <span className="block text-sm text-slate-400">{t.desc}</span>
                                                            </span>
                                                            <ChevronRight size={18} aria-hidden="true" className="text-slate-500 transition group-hover:translate-x-0.5" />
                                                      </button>
                                                </li>
                                          ))}
                                    </ul>
                              ) : (
                                    <div onMouseDown={(e) => e.stopPropagation()}>
                                          <NewTaskForm
                                                onSubmit={addTask} onCancel={closeAddModal} saving={saving}
                                                type={issueType} setType={setIssueType} priority={priority} setPriority={setPriority}
                                                members={TEAM_MEMBERS} assignees={selectedAssignees} toggleAssignee={toggleAssignee}
                                                labels={ALL_LABELS} selectedLabels={selectedLabels} toggleLabel={toggleLabel}
                                                newLabel={labelSearch} setNewLabel={setLabelSearch} addLabel={createLabelFromSearch}
                                                deadline={deadline} setDeadline={setDeadline}
                                                description={newDescription} setDescription={setNewDescription}
                                                files={imageFiles} pickFiles={handleImagesPick} removeFile={(idx) => setImageFiles((prev) => prev.filter((_, n) => n !== idx))}
                                          />
                                    </div>
                              )}
                        </div>
                  </Modal>

                  <Modal open={viewModalOpen} onClose={closeViewModal}>
                        {selectedTask && (
                              <TaskDetailsModal
                                    key={selectedTask.id}
                                    task={liveSelected || selectedTask}
                                    members={TEAM_MEMBERS}
                                    isAdmin={isAdmin}
                                    meId={meta.me}
                                    onClose={closeViewModal}
                                    onChanged={() => refetch()}
                                    onDeleted={() => { closeViewModal(); refetch(); }}
                              />
                        )}
                  </Modal>
            </>
      );
}

export default TaskManagement;
