"use client";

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

import { joinSpaceAction, type JoinSpaceState } from "./actions";

const initialState: JoinSpaceState = {
  error: "",
  success: "",
};

export default function JoinSpacePage() {
  const [state, formAction, pending] = useActionState(joinSpaceAction, initialState);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-pink-200/60 shadow-xl shadow-pink-500/5">
        <CardHeader className="space-y-2">
          <p className="text-sm font-medium text-pink-500">Private setup</p>
          <CardTitle className="text-2xl">Join Love Space</CardTitle>
          <CardDescription>Enter invite code from partner.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="invite_code" className="text-sm font-medium">
                Invite code
              </label>
              <Input
                id="invite_code"
                name="invite_code"
                placeholder="LOVE-X82KQ1"
                className="uppercase tracking-[0.2em]"
                autoCapitalize="characters"
                spellCheck={false}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Joining..." : "Join space"}
            </Button>
            <div aria-live="polite" className="min-h-5 text-sm">
              {state.error ? <p className="text-red-600">{state.error}</p> : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
