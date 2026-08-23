import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

const primaryCta = `${buttonVariants({ size: "lg" })} rounded-full px-6`;
const secondaryCta = `${buttonVariants({ variant: "outline", size: "lg" })} rounded-full px-6`;

export default async function WelcomePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    redirect("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-2xl rounded-3xl border border-pink-200/60 bg-white/90 p-8 text-center shadow-xl shadow-pink-500/5 backdrop-blur dark:bg-black/40 sm:p-12">
        <p className="mb-4 text-sm font-medium uppercase tracking-[0.25em] text-pink-500">
          Lovers Space
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          ❤️ Welcome to Lovers Space
        </h1>
        <p className="mt-4 text-lg text-muted-foreground sm:text-xl">
          Create your private world for two
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/dashboard/create-space" className={primaryCta}>
            Create Love Space ❤️
          </Link>
          <Link href="/dashboard/join-space" className={secondaryCta}>
            Join Love Space ❤️
          </Link>
        </div>
      </section>
    </main>
  );
}
