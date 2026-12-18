import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { api, errorMessage, qs } from "./api";
import { useAuth } from "./auth";
import { useRewards } from "./rewards";
import type {
  CommentItem,
  DevDashboard,
  LeaderboardEntry,
  MySubmission,
  NotificationItem,
  OrgDashboard,
  Paginated,
  ProfileResponse,
  ProjectCard,
  ProjectDetail,
  Rewards,
  Stats,
  Submission,
} from "./types";

export interface ProjectFilters {
  q?: string;
  category?: string;
  tech?: string;
  type?: "paid" | "volunteer";
  status?: "open" | "reviewing" | "closed" | "active";
  difficulty?: string;
  orgType?: "mei" | "ong";
  owner?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export const keys = {
  projects: (filters: ProjectFilters) => ["projects", filters] as const,
  project: (id: number) => ["project", id] as const,
  comments: (id: number) => ["comments", id] as const,
  submissions: (id: number) => ["submissions", id] as const,
  meta: ["projects-meta"] as const,
  profile: (username: string) => ["profile", username] as const,
  dashboard: ["dashboard"] as const,
  notifications: (filter: string) => ["notifications", filter] as const,
  unread: ["notifications", "unread"] as const,
  leaderboard: (period: string) => ["leaderboard", period] as const,
  stats: ["stats"] as const,
  mine: (kind: string) => ["mine", kind] as const,
};

/* ───────────── Leitura ───────────── */

export const useProjects = (filters: ProjectFilters) =>
  useQuery({
    queryKey: keys.projects(filters),
    queryFn: () => api.get<Paginated<ProjectCard>>(`/projects${qs({ ...filters })}`),
    placeholderData: keepPreviousData,
  });

export const useProject = (id: number) =>
  useQuery({ queryKey: keys.project(id), queryFn: () => api.get<ProjectDetail>(`/projects/${id}`), enabled: Number.isFinite(id) });

export const useProjectMeta = () =>
  useQuery({
    queryKey: keys.meta,
    queryFn: () => api.get<{ categories: { name: string; count: number }[]; technologies: { name: string; count: number }[] }>("/projects/meta"),
    staleTime: 5 * 60_000,
  });

export const useComments = (id: number) =>
  useQuery({ queryKey: keys.comments(id), queryFn: () => api.get<{ items: CommentItem[]; total: number }>(`/projects/${id}/comments`) });

export const useSubmissions = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: keys.submissions(id),
    queryFn: () => api.get<{ items: Submission[]; total: number; isOwner: boolean }>(`/projects/${id}/submissions`),
    enabled,
  });

export const useProfile = (username: string) =>
  useQuery({ queryKey: keys.profile(username), queryFn: () => api.get<ProfileResponse>(`/users/${username}`), enabled: Boolean(username) });

export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api.get<DevDashboard | OrgDashboard>("/users/me/dashboard") });

export const useLeaderboard = (period: string) =>
  useQuery({
    queryKey: keys.leaderboard(period),
    queryFn: () => api.get<{ items: LeaderboardEntry[]; me: LeaderboardEntry | null }>(`/leaderboard${qs({ period })}`),
    placeholderData: keepPreviousData,
  });

export const useStats = () => useQuery({ queryKey: keys.stats, queryFn: () => api.get<Stats>("/stats"), staleTime: 60_000 });

export const useNotifications = (filter: "all" | "unread", enabled = true) =>
  useQuery({
    queryKey: keys.notifications(filter),
    queryFn: () => api.get<{ items: NotificationItem[]; unreadCount: number }>(`/notifications${qs({ filter })}`),
    enabled,
  });

export const useUnreadCount = (enabled: boolean) =>
  useQuery({
    queryKey: keys.unread,
    queryFn: () => api.get<{ unreadCount: number }>("/notifications/unread-count"),
    enabled,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

export const useMySubmissions = () =>
  useQuery({
    queryKey: keys.mine("submissions"),
    queryFn: () => api.get<{ items: (MySubmission & { project: ProjectCard })[] }>("/users/me/submissions"),
  });

export const useMyProjects = () =>
  useQuery({ queryKey: keys.mine("projects"), queryFn: () => api.get<{ items: ProjectCard[] }>("/users/me/projects") });

export const useBookmarks = () =>
  useQuery({ queryKey: keys.mine("bookmarks"), queryFn: () => api.get<{ items: ProjectCard[] }>("/users/me/bookmarks") });

/* ───────────── Escrita ───────────── */

function patchProjectEverywhere(client: QueryClient, id: number, patch: Partial<ProjectCard>) {
  client.setQueriesData<Paginated<ProjectCard>>({ queryKey: ["projects"] }, (old) =>
    old ? { ...old, items: old.items.map((p) => (p.id === id ? { ...p, ...patch } : p)) } : old,
  );
  client.setQueryData<ProjectDetail>(keys.project(id), (old) => (old ? { ...old, ...patch } : old));
}

/** Exige login: leva para a tela de entrar e volta para cá depois. */
export function useRequireAuth() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (action: string) => {
    if (user) return true;
    toast(`Entre na sua conta para ${action}.`);
    navigate(`/entrar?voltar=${encodeURIComponent(window.location.pathname)}`);
    return false;
  };
}

export function useToggleLike() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, liked }: { id: number; liked: boolean }) =>
      liked ? api.delete<{ likesCount: number }>(`/projects/${id}/like`) : api.post<{ likesCount: number }>(`/projects/${id}/like`),
    onMutate: ({ id, liked }) => {
      const detail = client.getQueryData<ProjectDetail>(keys.project(id));
      const count = detail?.likesCount ?? 0;
      patchProjectEverywhere(client, id, { liked: !liked, likesCount: Math.max(0, count + (liked ? -1 : 1)) });
    },
    onSuccess: (data, { id, liked }) => patchProjectEverywhere(client, id, { liked: !liked, likesCount: data.likesCount }),
    onError: (error, { id, liked }) => {
      patchProjectEverywhere(client, id, { liked });
      toast.error(errorMessage(error));
    },
  });
}

export function useToggleBookmark() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, bookmarked }: { id: number; bookmarked: boolean }) =>
      bookmarked ? api.delete(`/projects/${id}/bookmark`) : api.post(`/projects/${id}/bookmark`),
    onMutate: ({ id, bookmarked }) => patchProjectEverywhere(client, id, { bookmarked: !bookmarked }),
    onSuccess: (_d, { bookmarked }) => {
      toast.success(bookmarked ? "Removido dos salvos." : "Salvo! Veja em Salvos quando quiser.");
      client.invalidateQueries({ queryKey: keys.mine("bookmarks") });
    },
    onError: (error, { id, bookmarked }) => {
      patchProjectEverywhere(client, id, { bookmarked });
      toast.error(errorMessage(error));
    },
  });
}

/** Mutação que devolve recompensas: celebra e atualiza o usuário logado. */
export function useRewardingMutation<TVars, TData extends { rewards?: Rewards }>(fn: (vars: TVars) => Promise<TData>, options: { onSuccess?: (data: TData, vars: TVars) => void; invalidate?: readonly unknown[][] } = {}) {
  const client = useQueryClient();
  const { celebrate } = useRewards();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      if (data.rewards) celebrate(data.rewards);
      client.invalidateQueries({ queryKey: ["me"] });
      options.invalidate?.forEach((key) => client.invalidateQueries({ queryKey: key }));
      options.onSuccess?.(data, vars);
    },
  });
}
