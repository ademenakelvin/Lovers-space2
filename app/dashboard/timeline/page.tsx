import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const backLinkClassName = `${buttonVariants({ variant: "outline", size: "lg" })} rounded-full px-6`;

export default function TimelinePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/80 via-background to-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Milestones</p>
              <CardTitle className="text-3xl tracking-tight sm:text-4xl">Timeline</CardTitle>
              <CardDescription className="text-base">
                Relationship moments in order, from first spark to forever.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                ["First meet", "The moment story began."],
                ["First message", "Little note, big feeling."],
                ["Anniversary", "A date worth keeping."],
              ].map(([title, body]) => (
                <div key={title} className="flex gap-4 rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="mt-1 h-3 w-3 rounded-full bg-pink-500" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Empty state</p>
              <CardTitle className="text-2xl">Timeline not built yet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Milestones, photos, and dates will appear here.
              </p>
              <div className="rounded-3xl border border-dashed border-pink-200/80 bg-pink-50/50 p-5 dark:border-white/10 dark:bg-white/5">
                <p className="text-sm font-medium text-foreground">Coming soon:</p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <li>• Saved dates</li>
                  <li>• Shared photos</li>
                  <li>• Story milestones</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </section>

        <div className="flex justify-start">
          <Link href="/dashboard" className={backLinkClassName}>
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
