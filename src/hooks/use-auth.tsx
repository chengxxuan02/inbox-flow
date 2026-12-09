import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

interface AuthState {
  user: User | null;
  /** False until the browser has checked for an existing session. */
  ready: boolean;
}

const AuthContext = createContext<AuthState>({ user: null, ready: false });

/** The app's only auth listener. Mounted once in the root route. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ user: null, ready: false });
  const lastUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const apply = (user: User | null) => {
      const changed = lastUserId.current !== undefined && lastUserId.current !== (user?.id ?? null);
      lastUserId.current = user?.id ?? null;
      setState((current) => (current.ready && current.user?.id === user?.id ? current : { user, ready: true }));
      return changed;
    };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const changed = apply(session?.user ?? null);
      // Token refreshes and tab focus re-announce the same person; only a real change reloads data.
      if (!changed || (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED")) return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    void supabase.auth.getSession().then(({ data: current }) => apply(current.session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
