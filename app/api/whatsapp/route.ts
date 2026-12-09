import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || !profile || !["super_admin", "group_admin"].includes(profile.role)) {
    return NextResponse.json({ error: "WhatsApp workspace access is restricted to CRM administrators." }, { status: 403 });
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from("wa_workspaces")
    .select("id, name, connection_status, display_phone_number, created_at")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (workspaceError) {
    return NextResponse.json({ error: "Unable to load WhatsApp workspace." }, { status: 500 });
  }

  if (!workspace) {
    return NextResponse.json({ workspace: null, conversations: [], cases: [] });
  }

  const [conversationResult, caseResult] = await Promise.all([
    supabase
      .from("wa_conversations")
      .select("id, status, priority, last_message_at, last_message_preview, human_takeover, assigned_to, wa_contacts(display_name, phone_e164, contact_category, automation_mode)")
      .eq("workspace_id", workspace.id)
      .order("last_message_at", { ascending: false })
      .limit(50),
    supabase
      .from("wa_cases")
      .select("id, title, service_type, status, priority, created_at")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (conversationResult.error || caseResult.error) {
    return NextResponse.json({ error: "Unable to load WhatsApp activity." }, { status: 500 });
  }

  return NextResponse.json({
    workspace,
    conversations: conversationResult.data ?? [],
    cases: caseResult.data ?? [],
  });
}
