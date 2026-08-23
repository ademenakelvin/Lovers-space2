import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const backLinkClassName = `${buttonVariants({ variant: "outline", size: "lg" })} rounded-full px-6`;

export default function JournalPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/80 via-background to-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Private words</p>
              <CardTitle className="text-3xl tracking-tight sm:text-4xl">Journal</CardTitle>
              <CardDescription className="text-base">
                Space for private reflections, love letters, and quiet notes.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              {[
                ["Private", "Only you two can read it."],
                ["Date", "Each note keeps its moment."],
                ["Prompt", "Little spark for a new entry."],
              ].map(([title, body]) => (
                <div key={title} className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{title}</p>
                  <p className="mt-2 text-sm font-medium leading-6 text-foreground">{body}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
            <CardHeader className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Empty state</p>
              <CardTitle className="text-2xl">No journal entries yet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Your private notes land here when composer ships.
              </p>
              <div className="rounded-3xl border border-dashed border-pink-200/80 bg-pink-50/50 p-5 dark:border-white/10 dark:bg-white/5">
                <p className="text-sm font-medium text-foreground">A place for:</p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <li>• Love letters</li>
                  <li>• Reflections</li>
                  <li>• Tiny promises</li>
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
