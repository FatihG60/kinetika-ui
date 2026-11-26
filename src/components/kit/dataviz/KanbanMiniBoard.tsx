import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  Kanban,
  Plus,
} from 'lucide-react';

export type KanbanColumnId = 'queued' | 'in-progress' | 'shipped';
export type KanbanPriority = 'P0' | 'P1' | 'P2';

export interface KanbanTask {
  id: string;
  code: string;
  title: string;
  tag: string;
  priority: KanbanPriority;
  column: KanbanColumnId;
}

export interface KanbanMiniBoardProps {
  /** Displays the inline Add Task form for pushing new items to Queued */
  allowAdd?: boolean;
  /** Enables compact card padding and tighter column spacing */
  compact?: boolean;
  /** Accent hex color applied to active drop zones, progress bar, and add button */
  accentColor?: string;
  /** Optional custom initial sprint tasks */
  initialTasks?: KanbanTask[];
  /** Optional utility classes applied to the outer sprint board */
  className?: string;
}

const COLUMNS: { id: KanbanColumnId; label: string }[] = [
  { id: 'queued', label: 'Queued' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'shipped', label: 'Shipped' },
];

const DEFAULT_TASKS: KanbanTask[] = [
  {
    id: 'task-1',
    code: 'KIN-201',
    title: 'Clamp RAF delta time across shader passes',
    tag: 'webgl',
    priority: 'P0',
    column: 'queued',
  },
  {
    id: 'task-2',
    code: 'KIN-202',
    title: 'Add keyboard rewind on completed steps',
    tag: 'a11y',
    priority: 'P1',
    column: 'queued',
  },
  {
    id: 'task-3',
    code: 'KIN-203',
    title: 'Wire ResizeObserver bounds to split handle',
    tag: 'layout',
    priority: 'P0',
    column: 'in-progress',
  },
  {
    id: 'task-4',
    code: 'KIN-204',
    title: 'Stream telemetry ring buffer snapshots',
    tag: 'metrics',
    priority: 'P2',
    column: 'in-progress',
  },
  {
    id: 'task-5',
    code: 'KIN-205',
    title: 'Publish zero-dependency React 19 types',
    tag: 'core',
    priority: 'P1',
    column: 'shipped',
  },
];

const PRIORITY_COLORS: Record<KanbanPriority, string> = {
  P0: '#EF4444',
  P1: '#F59E0B',
  P2: '#9499A6',
};

const NEXT_PRIORITY: Record<KanbanPriority, KanbanPriority> = {
  P0: 'P1',
  P1: 'P2',
  P2: 'P0',
};

interface PointerDragState {
  taskId: string;
  x: number;
  y: number;
  width: number;
  offsetX: number;
  offsetY: number;
}

export const KanbanMiniBoard: React.FC<KanbanMiniBoardProps> = ({
  allowAdd = true,
  compact = false,
  accentColor = '#3B82F6',
  initialTasks,
  className = '',
}) => {
  const [tasks, setTasks] = useState<KanbanTask[]>(() =>
    initialTasks && initialTasks.length > 0 ? initialTasks : DEFAULT_TASKS,
  );
  const [newTitle, setNewTitle] = useState<string>('');
  const [newPriority, setNewPriority] = useState<KanbanPriority>('P1');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<KanbanColumnId | null>(null);
  const [pointerDrag, setPointerDrag] = useState<PointerDragState | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(680);

  const nextNumRef = useRef<number>(206);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const columnRefs = useRef<Record<KanbanColumnId, HTMLDivElement | null>>({
    queued: null,
    'in-progress': null,
    shipped: null,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateWidth = (w: number) => {
      if (Number.isFinite(w) && w > 0) setContainerWidth(Math.round(w));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) updateWidth(rect.width);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) updateWidth(box.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const counts = useMemo(() => {
    const map: Record<KanbanColumnId, number> = {
      queued: 0,
      'in-progress': 0,
      shipped: 0,
    };
    for (const t of tasks) {
      map[t.column] += 1;
    }
    return map;
  }, [tasks]);

  const shippedPct = tasks.length > 0 ? Math.round((counts.shipped / tasks.length) * 100) : 0;

  const moveTaskToColumn = (taskId: string, targetCol: KanbanColumnId) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, column: targetCol } : t)),
    );
  };

  const stepTaskColumn = (taskId: string, dir: -1 | 1) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const idx = COLUMNS.findIndex((c) => c.id === t.column);
        const nextIdx = Math.max(0, Math.min(COLUMNS.length - 1, idx + dir));
        return { ...t, column: COLUMNS[nextIdx].id };
      }),
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const num = nextNumRef.current;
    nextNumRef.current += 1;
    setTasks((prev) => [
      {
        id: `task-${num}`,
        code: `KIN-${num}`,
        title: trimmed,
        tag: 'sprint',
        priority: newPriority,
        column: 'queued',
      },
      ...prev,
    ]);
    setNewTitle('');
  };

  // Hit-test pointer coordinates against column bounding boxes
  const resolveColumnAtPoint = (clientX: number, clientY: number): KanbanColumnId | null => {
    for (const col of COLUMNS) {
      const el = columnRefs.current[col.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return col.id;
      }
    }
    return null;
  };

  // Pointer-capture drag on grip handle (supports mouse & touch cleanly alongside HTML5 DnD)
  const handleGripPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    taskId: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const cardEl = e.currentTarget.closest('[data-kanban-card="true"]') as HTMLElement | null;
    const rect = cardEl?.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggedId(taskId);
    setPointerDrag({
      taskId,
      x: e.clientX,
      y: e.clientY,
      width: rect?.width ?? 190,
      offsetX: rect ? e.clientX - rect.left : 20,
      offsetY: rect ? e.clientY - rect.top : 16,
    });
    setDragOverCol(resolveColumnAtPoint(e.clientX, e.clientY));
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerDrag) return;
    setPointerDrag((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null,
    );
    setDragOverCol(resolveColumnAtPoint(e.clientX, e.clientY));
  };

  const handleGripPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerDrag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const targetCol = resolveColumnAtPoint(e.clientX, e.clientY);
    if (targetCol) {
      moveTaskToColumn(pointerDrag.taskId, targetCol);
    }
    setPointerDrag(null);
    setDraggedId(null);
    setDragOverCol(null);
  };

  const stacked = containerWidth < 540;
  const activePointerTask = pointerDrag
    ? tasks.find((t) => t.id === pointerDrag.taskId) ?? null
    : null;

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[720px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-2xl select-none ${className}`}
    >
      {/* Sprint Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <Kanban className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <h3 className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
            Sprint Dispatch Board
          </h3>
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {tasks.length} items
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#161922]">
            <div
              className="h-full rounded-full transition-[width] duration-200"
              style={{ width: `${shippedPct}%`, backgroundColor: '#22C55E' }}
            />
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">
            {shippedPct}% shipped
          </span>
        </div>
      </div>

      {/* Quick Add Task Form */}
      {allowAdd && (
        <form onSubmit={handleAddTask} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add task to Queued..."
            aria-label="New sprint task title"
            className="h-8 min-w-[180px] flex-1 rounded-md border border-[#2A2F40] bg-[#161922] px-3 text-[12px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors focus:border-[#3B82F6]"
          />

          <button
            type="button"
            onClick={() => setNewPriority((p) => NEXT_PRIORITY[p])}
            title="Cycle task priority"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: PRIORITY_COLORS[newPriority] }}
            />
            <span>{newPriority}</span>
          </button>

          <button
            type="submit"
            disabled={newTitle.trim().length === 0}
            className="inline-flex h-8 items-center gap-1 rounded-md px-3 text-[11.5px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            style={{ backgroundColor: accentColor }}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Add Task</span>
          </button>
        </form>
      )}

      {/* 3-Column Sprint Grid */}
      <div className={`mt-3.5 grid gap-2.5 ${stacked ? 'grid-cols-1' : 'grid-cols-3'}`}>
        {COLUMNS.map((col, colIdx) => {
          const colTasks = tasks.filter((t) => t.column === col.id);
          const isOver = dragOverCol === col.id;

          return (
            <div
              key={col.id}
              ref={(el) => {
                columnRefs.current[col.id] = el;
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={(e) => {
                const related = e.relatedTarget as Node | null;
                if (related && e.currentTarget.contains(related)) return;
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const dtId = e.dataTransfer.getData('text/plain') || draggedId;
                if (dtId) moveTaskToColumn(dtId, col.id);
                setDraggedId(null);
                setDragOverCol(null);
              }}
              className={`flex min-h-[210px] flex-col rounded-lg border bg-[#0A0B0E] p-2.5 transition-colors ${
                isOver ? 'bg-[#121622]' : 'border-[#1E2230]'
              }`}
              style={isOver ? { borderColor: accentColor } : undefined}
            >
              {/* Column Header */}
              <div className="mb-2 flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  {col.id === 'shipped' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
                  ) : (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: col.id === 'in-progress' ? accentColor : '#636875',
                      }}
                    />
                  )}
                  <span className="text-[11.5px] font-semibold text-[#ECEEF2]">{col.label}</span>
                </div>

                <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
                  {counts[col.id]}
                </span>
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-2">
                {colTasks.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded border border-dashed border-[#1E2230] p-3 text-center font-mono text-[10.5px] text-[#636875]">
                    Drop task here
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const isDraggingThis = draggedId === task.id;
                    return (
                      <div
                        key={task.id}
                        data-kanban-card="true"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', task.id);
                          setDraggedId(task.id);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverCol(null);
                        }}
                        className={`group rounded-md border border-[#1E2230] bg-[#161922] ${
                          compact ? 'p-2' : 'p-2.5'
                        } transition-all hover:border-[#2A2F40] ${
                          isDraggingThis ? 'opacity-40 scale-[0.98]' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              draggable={false}
                              aria-label={`Drag ${task.code}`}
                              onPointerDown={(e) => handleGripPointerDown(e, task.id)}
                              onPointerMove={handleGripPointerMove}
                              onPointerUp={handleGripPointerUp}
                              onPointerCancel={handleGripPointerUp}
                              className="cursor-grab text-[#636875] hover:text-[#ECEEF2] active:cursor-grabbing touch-none"
                            >
                              <GripVertical className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                            <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                              {task.code}
                            </span>
                          </div>

                          <span
                            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.5 font-mono text-[9.5px]"
                            style={{ color: PRIORITY_COLORS[task.priority] }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: PRIORITY_COLORS[task.priority] }}
                            />
                            {task.priority}
                          </span>
                        </div>

                        <p
                          className={`mt-1.5 font-medium leading-snug text-[#ECEEF2] ${
                            compact ? 'text-[11px]' : 'text-[11.5px]'
                          }`}
                        >
                          {task.title}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-1.5">
                          {!compact ? (
                            <span className="rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                              {task.tag}
                            </span>
                          ) : (
                            <span />
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={colIdx === 0}
                              onClick={() => stepTaskColumn(task.id, -1)}
                              aria-label={`Move ${task.code} left`}
                              className="rounded border border-[#2A2F40] bg-[#0F1117] p-1 text-[#9499A6] transition-colors hover:text-[#ECEEF2] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowLeft className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              disabled={colIdx === COLUMNS.length - 1}
                              onClick={() => stepTaskColumn(task.id, 1)}
                              aria-label={`Move ${task.code} right`}
                              className="rounded border border-[#2A2F40] bg-[#0F1117] p-1 text-[#9499A6] transition-colors hover:text-[#ECEEF2] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Pointer-Capture Ghost Card */}
      {pointerDrag && activePointerTask && (
        <div
          className="pointer-events-none fixed z-50 rounded-md border bg-[#161922] p-2.5 shadow-2xl"
          style={{
            left: `${pointerDrag.x - pointerDrag.offsetX}px`,
            top: `${pointerDrag.y - pointerDrag.offsetY}px`,
            width: `${pointerDrag.width}px`,
            borderColor: accentColor,
            transform: 'rotate(1.5deg) scale(1.02)',
          }}
        >
          <div className="flex items-center justify-between font-mono text-[10px] text-[#9499A6]">
            <span>{activePointerTask.code}</span>
            <span style={{ color: PRIORITY_COLORS[activePointerTask.priority] }}>
              {activePointerTask.priority}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] font-medium text-[#ECEEF2]">
            {activePointerTask.title}
          </p>
        </div>
      )}
    </div>
  );
};
