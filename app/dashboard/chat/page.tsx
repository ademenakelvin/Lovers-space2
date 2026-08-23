import { redirect } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import ChatRoom from "./chat-room";

type AuthUser = {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

type MemberRow = {
  user_id: string;
};

type SpaceRow = {
  id: string;
  invite_code: string;
  relationship_start: string | null;
};

type ProfileRow = {
  full_name: string | null;
};

type MessageRow = {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
};

function firstText(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string") {
      const text = value.trim();
      if (text) return text;
    }
  }

  return "";
}

function displayNameFromUser(user: AuthUser) {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  return firstText(metadata["full_name"], metadata["name"], metadata["nickname"], user.email) || "You";
}

export default async function ChatPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user as AuthUser | null;

  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("space_members")
    .select("space_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership?.space_id) redirect("/welcome");

  const [{ data: spaceData }, { data: partnerMemberData }, { data: messagesData }] = await Promise.all([
    supabase
      .from("spaces")
      .select("id, invite_code, relationship_start")
      .eq("id", membership.space_id)
      .maybeSingle(),
    supabase
      .from("space_members")
      .select("user_id")
      .eq("space_id", membership.space_id)
      .neq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id, sender_id, message, created_at")
      .eq("space_id", membership.space_id)
      .order("created_at", { ascending: true })
      .limit(100),
  ]);

  const space = spaceData as SpaceRow | null;
  if (!space) redirect("/welcome");

  const partnerMember = partnerMemberData as MemberRow | null;
  const partnerProfile = partnerMember?.user_id
    ? ((await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", partnerMember.user_id)
        .maybeSingle()).data as ProfileRow | null)
    : null;

  const partnerLabel = firstText(partnerProfile?.full_name) || "Partner";
  const meLabel = displayNameFromUser(user);
  const messages = (messagesData ?? []) as MessageRow[];

  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/80 via-background to-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <ChatRoom
          spaceId={space.id}
          inviteCode={space.invite_code}
          relationshipStart={space.relationship_start}
          user={{ id: user.id, name: meLabel }}
          partner={{ id: partnerMember?.user_id ?? "", name: partnerLabel }}
          initialMessages={messages}
        />
      </div>
    </main>
  );
}
