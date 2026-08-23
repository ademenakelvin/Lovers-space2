import Link from "next/link";
import { redirect } from "next/navigation";

import RelationshipTimer from "@/components/dashboard/relationship-timer";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type AuthUser = {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

type SpaceRow = {
  id: string;
  invite_code: string;
  relationship_start: string | null;
};

type MemberRow = {
  user_id: string;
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

type MemoryRow = {
  id: string;
  caption: string | null;
  image_url: string;
  created_at: string;
};

const loveQuote =
  "Love is not about how many days, months, or years you have been together. Love is about how much you love each other every single day.";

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

async function displayNameFromUserId(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.getUserById(userId);
  const user = data.user;
  return (
    firstText(
      user?.user_metadata?.full_name,
      user?.user_metadata?.name,
      user?.email
    ) || "Partner"
  );
}

function getPartnerId(userId: string, partnerMember: MemberRow | null) {
  return partnerMember?.user_id && partnerMember.user_id !== userId ? partnerMember.user_id : "";
}

async function loadPartnerLabel(userId: string, partnerMember: MemberRow | null) {
  const partnerId = getPartnerId(userId, partnerMember);
  if (!partnerId) return "Partner";

  const adminLabel = await displayNameFromUserId(partnerId);
  return adminLabel || "Partner";
}

function profileNameFromUser(user: AuthUser | null) {
  const metadata = (user?.user_metadata ?? {}) as Record<string, unknown>;
  return firstText(metadata["full_name"], metadata["name"], metadata["nickname"], user?.email) || "You";
}

function partnerNameFallback(partnerProfile: ProfileRow | null) {
  return firstText(partnerProfile?.full_name) || "Partner";
}

function partnerSenderLabel(messageSenderId: string, userId: string, meLabel: string, partnerLabel: string) {
  if (messageSenderId === userId) return meLabel;
  if (partnerLabel && messageSenderId !== userId) return partnerLabel;
  return "Love note";
}

function partnerDisplayName(partnerProfile: ProfileRow | null) {
  return firstText(partnerProfile?.full_name) || "Partner";
}

function partnerDisplayNameFromMeta(meta: Record<string, unknown> | null | undefined) {
  return firstText(meta?.full_name, meta?.name) || "Partner";
}

function personNameFallback(user: AuthUser | null) {
  return displayNameFromUser(user ?? { id: "" });
}

function partnerUserNameFallback(name: string | null | undefined) {
  return firstText(name) || "Partner";
}

function partnerLabelFromUserMetadata(meta: Record<string, unknown> | null | undefined) {
  return firstText(meta?.full_name, meta?.name) || "Partner";
}

function partnerDisplayNameFromUser(user: AuthUser | null) {
  const metadata = (user?.user_metadata ?? {}) as Record<string, unknown>;
  return firstText(metadata["full_name"], metadata["name"], metadata["nickname"], user?.email) || "Partner";
}

function formatDate(date: string | null) {
  if (!date) return "No start date yet";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  if (!Number.isFinite(diff) || diff < 60_000) return "now";

  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return `${Math.floor(diff / 60_000)}m`;

  const days = Math.floor(hours / 24);
  if (days < 1) return `${hours}h`;

  const weeks = Math.floor(days / 7);
  if (weeks < 1) return `${days}d`;

  return `${weeks}w`;
}

function trimText(text: string, limit = 110) {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > limit ? `${compact.slice(0, limit).trimEnd()}…` : compact;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user as AuthUser | null;

  if (!user) redirect("/login");

  const meLabel = displayNameFromUser(user);

  const { data: membership } = await supabase
    .from("space_members")
    .select("space_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership?.space_id) redirect("/welcome");

  const [{ data: spaceData }, { data: partnerMemberData }, { data: messagesData }, { data: memoriesData }] =
    await Promise.all([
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
        .order("created_at", { ascending: false })
        .limit(3),
      supabase
        .from("memories")
        .select("id, caption, image_url, created_at")
        .eq("space_id", membership.space_id)
        .order("created_at", { ascending: false })
        .limit(3),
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
  const coupleLabel = `${meLabel} & ${partnerLabel}`;
  const startedAt = space.relationship_start ? `${space.relationship_start}T00:00:00Z` : null;
  const messages = (messagesData ?? []) as MessageRow[];
  const memories = (memoriesData ?? []) as MemoryRow[];
  const inviteCode = space.invite_code;
  const partnerId = partnerMember?.user_id ?? "";

  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/80 via-background to-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="grid gap-6 lg:grid-cols-[1.35fr_0.9fr]">
          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">
                Private home
              </p>
              <CardTitle className="text-3xl tracking-tight sm:text-4xl">{coupleLabel}</CardTitle>
              <CardDescription className="max-w-2xl text-base">
                One quiet place for messages, memories, journal notes, and every small thing that keeps you close.
              </CardDescription>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-pink-200/70 bg-pink-50/90 px-4 py-2 font-mono text-sm tracking-[0.2em] text-pink-600 dark:border-white/10 dark:bg-white/5 dark:text-pink-200">
                  {inviteCode}
                </span>
                <span className="text-sm text-muted-foreground">Invite code</span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Since</p>
                <p className="mt-2 text-lg font-semibold">{formatDate(space.relationship_start)}</p>
              </div>
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Timer</p>
                <div className="mt-2 text-2xl font-semibold">
                  <RelationshipTimer startedAt={startedAt} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {space.relationship_start ? "Love in motion" : "Waiting for your love story"}
                </p>
              </div>
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Space</p>
                <p className="mt-2 text-lg font-semibold">{messages.length} notes</p>
                <p className="mt-1 text-sm text-muted-foreground">{memories.length} memories ready</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Love quote</p>
              <CardTitle className="text-2xl">Small reminder</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <blockquote className="text-lg leading-8 text-foreground">“{loveQuote}”</blockquote>
              <p className="text-sm text-muted-foreground">Started {formatDate(space.relationship_start)}.</p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="border-pink-200/60 bg-white/90 shadow-lg shadow-pink-500/5 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader>
              <CardTitle className="text-xl">Latest messages</CardTitle>
              <CardDescription>Last 3 notes from your shared chat.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {messages.length ? (
                  messages.map((message) => {
                    const sender =
                      message.sender_id === user.id
                        ? meLabel
                        : message.sender_id === partnerId
                          ? partnerLabel
                          : "Love note";

                    return (
                      <li
                        key={message.id}
                        className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5"
                      >
                        <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.24em] text-muted-foreground">
                          <span>{sender}</span>
                          <span>{timeAgo(message.created_at)}</span>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-foreground">{trimText(message.message)}</p>
                      </li>
                    );
                  })
                ) : (
                  <li className="rounded-2xl border border-dashed border-pink-200/70 p-4 text-sm text-muted-foreground">
                    No messages yet.
                  </li>
                )}
              </ul>
            </CardContent>
          </Card>

          <Card className="border-pink-200/60 bg-white/90 shadow-lg shadow-pink-500/5 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader>
              <CardTitle className="text-xl">Latest memories</CardTitle>
              <CardDescription>Last 3 moments saved to space.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {memories.length ? (
                  memories.map((memory) => (
                    <li
                      key={memory.id}
                      className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.24em] text-muted-foreground">
                        <span>{memory.caption ? "Memory" : "Untitled"}</span>
                        <span>{timeAgo(memory.created_at)}</span>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-foreground">
                        {trimText(memory.caption || "Memory saved in your shared space.", 120)}
                      </p>
                    </li>
                  ))
                ) : (
                  <li className="rounded-2xl border border-dashed border-pink-200/70 p-4 text-sm text-muted-foreground">
                    No memories yet.
                  </li>
                )}
              </ul>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["/dashboard/chat", "Chat", "Open shared messages and keep the conversation alive."],
            ["/dashboard/memories", "Memories", "Browse saved photos and captions from your story."],
            ["/dashboard/journal", "Journal", "Write private notes, reflections, and little love letters."],
            ["/dashboard/timeline", "Timeline", "See the arc of your relationship, one moment at a time."],
          ].map(([href, title, description]) => (
            <Link key={href} href={href} className="group block h-full">
              <Card className="h-full border-pink-200/60 bg-white/90 transition duration-200 group-hover:-translate-y-1 group-hover:border-pink-300/80 group-hover:shadow-xl group-hover:shadow-pink-500/10 dark:bg-zinc-950/80">
                <CardHeader className="space-y-2">
                  <CardTitle className="text-xl">{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-pink-500">Open now →</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
