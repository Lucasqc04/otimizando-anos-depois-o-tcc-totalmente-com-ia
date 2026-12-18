import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Rewards, SelfUser } from "./types";
import { useRewards } from "./rewards";

interface AuthContextValue {
  user: SelfUser | null;
  status: "loading" | "authenticated" | "guest";
  isOrg: boolean;
  login: (identifier: string, password: string) => Promise<SelfUser>;
  completeSession: (payload: { user: SelfUser; rewards?: Rewards }) => void;
  logout: () => Promise<void>;
  setUser: (user: SelfUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const ME_KEY = ["me"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { celebrate } = useRewards();
  const celebrated = useRef(false);

  const me = useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      const data = await api.get<{ user: SelfUser | null; rewards: Rewards }>("/auth/session");
      return data.user ? (data as { user: SelfUser; rewards: Rewards }) : null;
    },
    staleTime: 60_000,
    retry: false,
  });

  // O primeiro acesso do dia rende XP: celebramos uma vez quando a sessão carrega.
  useEffect(() => {
    if (!celebrated.current && me.data?.rewards && me.data.rewards.xp > 0) {
      celebrated.current = true;
      celebrate(me.data.rewards);
    }
  }, [me.data, celebrate]);

  const completeSession = useCallback(
    (payload: { user: SelfUser; rewards?: Rewards }) => {
      celebrated.current = true;
      queryClient.setQueryData(ME_KEY, { user: payload.user, rewards: { xp: 0, levelUp: null, badges: [] } });
      if (payload.rewards) celebrate(payload.rewards);
      queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    },
    [queryClient, celebrate],
  );

  const login = useCallback(
    async (identifier: string, password: string) => {
      const data = await api.post<{ user: SelfUser; rewards: Rewards }>("/auth/login", { identifier, password });
      completeSession(data);
      return data.user;
    },
    [completeSession],
  );

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => undefined);
    queryClient.setQueryData(ME_KEY, null);
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
  }, [queryClient]);

  const setUser = useCallback(
    (user: SelfUser) => queryClient.setQueryData(ME_KEY, (old: { rewards: Rewards } | null) => ({ rewards: old?.rewards ?? { xp: 0, levelUp: null, badges: [] }, user })),
    [queryClient],
  );

  const user = me.data?.user ?? null;
  const status = me.isPending ? "loading" : user ? "authenticated" : "guest";

  return (
    <AuthContext.Provider value={{ user, status, isOrg: user?.role === "mei" || user?.role === "ong", login, completeSession, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth fora do AuthProvider");
  return ctx;
}
