import { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import type { Task, CreateTaskPayload, UpdateTaskPayload } from '../types/task';
import * as taskApi from '../services/taskApi';

interface UseTasksReturn {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  filter: string;
  setFilter: (filter: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeTag: string;
  setActiveTag: (tag: string) => void;
  activePriority: string;
  setActivePriority: (priority: string) => void;
  allTags: string[];
  addTask: (payload: CreateTaskPayload) => Promise<void>;
  duplicateTask: (task: Task) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  permanentlyDeleteTask: (id: string) => Promise<void>;
  restoreTask: (id: string) => Promise<void>;
  archiveTask: (id: string) => Promise<void>;
  unarchiveTask: (id: string) => Promise<void>;
  editTask: (id: string, payload: UpdateTaskPayload) => Promise<void>;
  toggleSubtask: (taskId: string, subtaskIndex: number) => Promise<void>;
  refresh: () => Promise<void>;
}

export const useTasks = (
  view: 'active' | 'archive' | 'trash' | 'completed' = 'active',
): UseTasksReturn => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('-createdAt');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [activePriority, setActivePriority] = useState<string>('all');
  const [allTags, setAllTags] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const tasksRef = useRef<Task[]>([]);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  // Stable ref for the refresh trigger so CRUD actions can call it
  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
    return Promise.resolve();
  }, []);

  // Debounce the search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Primary data fetch — inline async function avoids the setState-in-effect lint warning
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const params: Record<string, string> = { sort: sortBy, view };
        if (filter !== 'all') params.status = filter;
        if (activeTag !== 'all') params.tag = activeTag;
        if (activePriority !== 'all') params.priority = activePriority;
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        const data = await taskApi.getTasks(params);

        if (cancelled) return; // component unmounted — skip state updates

        setTasks(data);
        const tagSet = new Set<string>();
        data.forEach((t) => t.tags?.forEach((tag) => tagSet.add(tag)));
        setAllTags(Array.from(tagSet).sort());
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to fetch tasks',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [
    filter,
    sortBy,
    debouncedSearch,
    activeTag,
    activePriority,
    view,
    refreshKey,
  ]);

  const addTask = async (payload: CreateTaskPayload) => {
    try {
      const newTask = await taskApi.createTask(payload);
      setTasks((prev) => [newTask, ...prev]);
    } catch (err) {
      toast.error('Failed to create task');
      throw err; // throw so TaskForm can catch it
    }
  };

  const duplicateTask = async (task: Task) => {
    try {
      const payload: CreateTaskPayload = {
        title: `${task.title} (Copy)`,
        description: task.description,
        priority: task.priority,
        tags: task.tags,
        estimatedMinutes: task.estimatedMinutes,
        subtasks: task.subtasks?.map((st) => ({
          title: st.title,
          isCompleted: false,
        })),
        isLongTerm: task.isLongTerm,
        dueDate: task.dueDate,
      };

      const newTask = await taskApi.createTask(payload);
      setTasks((prev) => [newTask, ...prev]);
      toast.success('Task duplicated successfully');
    } catch {
      toast.error('Failed to duplicate task');
    }
  };

  const toggleTask = async (id: string) => {
    const task = tasksRef.current.find((t) => t._id === id);
    if (!task) return;
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      const updated = await taskApi.updateTask(id, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));

      if (newStatus === 'completed') {
        toast(
          (t) => (
            <span className='flex items-center gap-3'>
              Task completed
              <button
                type='button'
                className='px-2 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs font-bold transition-colors'
                onClick={async () => {
                  toast.dismiss(t.id);
                  try {
                    const reverted = await taskApi.updateTask(id, { status: 'pending' });
                    setTasks((prev) => {
                      const exists = prev.some((item) => item._id === id);
                      return exists
                        ? prev.map((item) => (item._id === id ? reverted : item))
                        : [reverted, ...prev];
                    });
                  } catch {
                    toast.error('Failed to undo completion');
                  }
                }}
              >
                UNDO
              </button>
            </span>
          ),
          { duration: 4000 },
        );
      }
    } catch {
      toast.error('Failed to update task');
    }
  };

  const restoreTask = async (id: string) => {
    try {
      await taskApi.restoreTask(id);
      refresh();
      toast.success('Task restored');
    } catch {
      toast.error('Failed to restore task');
    }
  };

  const unarchiveTask = async (id: string) => {
    try {
      await taskApi.unarchiveTask(id);
      refresh();
      toast.success('Task restored from archive');
    } catch {
      toast.error('Failed to unarchive task');
    }
  };

  const removeTask = async (id: string) => {
    try {
      await taskApi.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));

      toast(
        (t) => (
          <span className='flex items-center gap-3'>
            Moved to trash
            <button
              type='button'
              className='px-2 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs font-bold transition-colors'
              onClick={() => {
                void restoreTask(id);
                toast.dismiss(t.id);
              }}
            >
              UNDO
            </button>
          </span>
        ),
        { duration: 5000 },
      );
    } catch {
      toast.error('Failed to move task to trash');
    }
  };

  const permanentlyDeleteTask = async (id: string) => {
    try {
      await taskApi.permanentlyDeleteTask(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      toast.success('Task permanently deleted');
    } catch {
      toast.error('Failed to permanently delete task');
    }
  };

  const archiveTask = async (id: string) => {
    try {
      await taskApi.archiveTask(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));

      toast(
        (t) => (
          <span className='flex items-center gap-3'>
            Moved to archive
            <button
              type='button'
              className='px-2 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs font-bold transition-colors'
              onClick={() => {
                void unarchiveTask(id);
                toast.dismiss(t.id);
              }}
            >
              UNDO
            </button>
          </span>
        ),
        { duration: 5000 },
      );
    } catch {
      toast.error('Failed to archive task');
    }
  };

  const editTask = async (id: string, payload: UpdateTaskPayload) => {
    try {
      const updated = await taskApi.updateTask(id, payload);
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
    } catch {
      toast.error('Failed to update task');
    }
  };

  const toggleSubtask = async (taskId: string, subtaskIndex: number) => {
    const task = tasksRef.current.find((t) => t._id === taskId);
    if (!task || !task.subtasks) return;

    // Deep clone the subtasks to avoid mutating state directly
    const updatedSubtasks = [...task.subtasks];
    updatedSubtasks[subtaskIndex] = {
      ...updatedSubtasks[subtaskIndex],
      isCompleted: !updatedSubtasks[subtaskIndex].isCompleted,
    };

    await editTask(taskId, { subtasks: updatedSubtasks });
  };

  return {
    tasks,
    loading,
    error,
    filter,
    setFilter,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    activeTag,
    setActiveTag,
    activePriority,
    setActivePriority,
    allTags,
    addTask,
    duplicateTask,
    toggleTask,
    removeTask,
    permanentlyDeleteTask,
    restoreTask,
    archiveTask,
    unarchiveTask,
    editTask,
    toggleSubtask,
    refresh,
  };
};
