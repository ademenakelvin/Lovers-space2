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

import { createSpaceAction, type CreateSpaceState } from "./actions";

const initialState: CreateSpaceState = {
  error: "",
};

export default function CreateSpacePage() {
  const [state, formAction, pending] = useActionState(createSpaceAction, initialState);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-pink-200/60 shadow-xl shadow-pink-500/5">
        <CardHeader className="space-y-2">
          <p className="text-sm font-medium text-pink-500">Private setup</p>
          <CardTitle className="text-2xl">Create Love Space</CardTitle>
          <CardDescription>
            Set relationship start date. We take you to dashboard after create.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="relationship_start" className="text-sm font-medium">
                Relationship start
              </label>
              <Input id="relationship_start" name="relationship_start" type="date" required />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Creating..." : "Create space"}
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
