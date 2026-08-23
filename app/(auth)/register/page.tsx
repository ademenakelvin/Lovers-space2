"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { registerAction, type AuthState } from "./actions";

const initialState: AuthState = { error: "", success: "" };

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-pink-200/60 shadow-xl shadow-pink-500/5">
        <CardHeader className="space-y-2">
          <p className="text-sm font-medium text-pink-500">Lovers Space</p>
          <CardTitle className="text-2xl">Create account</CardTitle>
          <CardDescription>
            Name, email, password. Then check your inbox.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">
                Name
              </label>
              <Input id="name" name="name" placeholder="Your name" required />
            </div>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                minLength={6}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Creating..." : "Create account"}
            </Button>
            <div aria-live="polite" className="min-h-5 text-sm">
              {state.error ? (
                <p className="text-red-600">{state.error}</p>
              ) : null}
              {state.success ? (
                <p className="text-emerald-600">{state.success}</p>
              ) : null}
            </div>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            Already have account?{" "}
            <Link href="/login" className="font-medium text-foreground underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
