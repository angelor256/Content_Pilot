import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { UserInfo, WorkspaceInfo } from "@/lib/types";
import { getCurrentUser, getWorkspace } from "@/lib/data/repository";
import { getAiUsage } from "@/lib/ai/queries";

export type WorkspaceRole = "owner" | "admin" | "editor" | "viewer";

export type AppSession =
  | { mode: "demo"; user: UserInfo; workspace: WorkspaceInfo }
  | { mode: "anonymous" }
  | {
      mode: "live";
      user: UserInfo;
      language: "en" | "es";
      workspace: WorkspaceInfo | null;
      role: WorkspaceRole | null;
    };

const PLAN_LABEL = { free: "Free", creator: "Creator", business: "Business", business_plus: "Business Plus" } as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Resolves who is using the app. Verified server-side on every request (cached per request). */
export const getSession = cache(async (): Promise<AppSession> => {
  if (!isSupabaseConfigured) return { mode: "demo", user: getCurrentUser(), workspace: getWorkspace() };

  const supabase = await createClient();
  let authUser = null;
  try {
    authUser = (await supabase.auth.getUser()).data.user;
  } catch {
    authUser = null;
  }
  if (!authUser) return { mode: "anonymous" };

  const [profileRes, memberRes] = await Promise.all([
    supabase.from("profiles").select("full_name, preferred_language").eq("id", authUser.id).maybeSingle(),
    supabase
      .from("workspace_members")
      .select("role, workspaces(id, name, plan)")
      .eq("user_id", authUser.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const email = authUser.email ?? "";
  const fullName = profileRes.data?.full_name?.trim() || email.split("@")[0] || "there";
  const user: UserInfo = { fullName, firstName: fullName.split(/\s+/)[0], email, initials: initials(fullName) };

  const ws = memberRes.data?.workspaces as unknown as { id: string; name: string; plan: keyof typeof PLAN_LABEL } | null | undefined;
  // Real AI usage for the month (empty until migration 0004 is applied).
  const aiUsage = ws ? await getAiUsage(ws.id) : null;
  const workspace: WorkspaceInfo | null = ws
    ? { id: ws.id, name: ws.name, plan: PLAN_LABEL[ws.plan] ?? "Free", isDemo: false, usage: aiUsage ? [{ label: "AI text this month", used: aiUsage.used, limit: aiUsage.limit }] : [] }
    : null;

  return {
    mode: "live",
    user,
    language: profileRes.data?.preferred_language === "es" ? "es" : "en",
    workspace,
    role: (memberRes.data?.role as WorkspaceRole | undefined) ?? null,
  };
});
