"use client";

import { useEffect, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

function loginUrl() {
  const destination = `${window.location.pathname}${window.location.search}`;
  const query = new URLSearchParams({ next: destination });
  return `/login?${query.toString()}`;
}

export function AuthSessionGuard({ children }: { children: ReactNode }) {
  useEffect(() => {
    const supabase = createClient();
    const recheckSession = async () => {
      if (window.location.pathname === "/login") return;
      const pageUserId = document.querySelector<HTMLElement>("[data-auth-user-id]")?.dataset.authUserId;
      const publicPage = (window.location.pathname === "/" && !pageUserId)
        || window.location.pathname === "/rolka"
        || window.location.pathname === "/prezentacja";
      if (publicPage) {
        document.documentElement.style.visibility = "";
        return;
      }
      document.documentElement.style.visibility = "hidden";
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!user || error) {
          window.location.replace(loginUrl());
          return;
        }
        if (pageUserId && pageUserId !== user.id) {
          window.location.replace(loginUrl());
          return;
        }
        document.documentElement.style.visibility = "";
      } catch {
        window.location.replace(loginUrl());
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void recheckSession();
    };
    const handlePopState = () => void recheckSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      const publicPage = (window.location.pathname === "/" && !document.querySelector("[data-auth-user-id]"))
        || window.location.pathname === "/rolka"
        || window.location.pathname === "/prezentacja";
      if (event === "SIGNED_OUT" && window.location.pathname !== "/login" && !publicPage) {
        document.documentElement.style.visibility = "hidden";
        window.location.replace("/login");
      }
    });

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("popstate", handlePopState);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return children;
}
