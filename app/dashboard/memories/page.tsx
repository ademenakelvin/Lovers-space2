import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type AuthUser = {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

type MemoryRow = {
  id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
};

type ProfileRow = {
  full_name: string | null;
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

function trimText(text: string, limit = 100) {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > limit ? `${compact.slice(0, limit).trimEnd()}…` : compact;
}

function EmptyMemoryCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="h-40 rounded-2xl border border-dashed border-pink-200/80 bg-white/60 dark:border-white/10 dark:bg-black/10" />
      <p className="mt-4 text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

export default async function MemoriesPage() {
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

  const [{ data: memoriesData }, { data: partnerMemberData }] = await Promise.all([
    supabase
      .from("memories")
      .select("id, image_url, caption, created_at")
      .eq("space_id", membership.space_id)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("space_members")
      .select("user_id")
      .eq("space_id", membership.space_id)
      .neq("user_id", user.id)
      .maybeSingle(),
  ]);

  const partnerProfile = partnerMemberData?.user_id
    ? ((await supabase.from("profiles").select("full_name").eq("id", partnerMemberData.user_id).maybeSingle()).data as ProfileRow | null)
    : null;

  const memories = (memoriesData ?? []) as MemoryRow[];
  const meLabel = displayNameFromUser(user);
  const partnerLabel = firstText(partnerProfile?.full_name) || "Partner";

  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/80 via-background to-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Memory vault</p>
              <CardTitle className="text-3xl tracking-tight sm:text-4xl">Moments saved</CardTitle>
              <CardDescription className="text-base">
                A soft wall for photos, captions, and tiny pieces of your story.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">You</p>
                <p className="mt-2 text-lg font-semibold">{meLabel}</p>
              </div>
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Partner</p>
                <p className="mt-2 text-lg font-semibold">{partnerLabel}</p>
              </div>
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Saved</p>
                <p className="mt-2 text-lg font-semibold">{memories.length} memories</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Empty state</p>
              <CardTitle className="text-2xl">First memory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                No upload flow yet. Layout ready for first photo when composer lands.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <EmptyMemoryCard title="Polaroid" body="Soft preview tile for first saved moment." />
                <EmptyMemoryCard title="Caption" body="Short note, date, and tiny heart detail." />
              </div>
            </CardContent>
          </Card>
        </section>

        {memories.length ? (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {memories.map((memory) => (
              <Card
                key={memory.id}
                className="overflow-hidden border-pink-200/60 bg-white/90 shadow-lg shadow-pink-500/5 backdrop-blur dark:bg-zinc-950/80"
              >
                <div className="h-52 bg-gradient-to-br from-pink-100 via-rose-50 to-white dark:from-pink-950 dark:via-zinc-900 dark:to-zinc-950">
                  <div className="flex h-full items-end justify-between p-4 text-xs uppercase tracking-[0.24em] text-pink-500">
                    <span>Memory</span>
                    <span>{timeAgo(memory.created_at)}</span>
                  </div>
                </div>
                <CardHeader className="space-y-2">
                  <CardTitle className="text-xl">{memory.caption ? "Saved memory" : "Untitled memory"}</CardTitle>
                  <CardDescription>{trimText(memory.caption || "A gentle moment saved in space.")}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Image URL ready for later preview: {memory.image_url}</p>
                </CardContent>
              </Card>
            ))}
          </section>
        ) : null}
      </div>
    </main>
  );
}
