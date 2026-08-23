"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error: string;
  success: string;
};

function getValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function loginAction(
  _state: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = getValue(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Fill all fields.", success: "" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Login failed.", success: "" };
  }

  const { data: spaceMember, error: membershipError } = await supabase
    .from("space_members")
    .select("space_id")
    .eq("user_id", data.user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    return { error: membershipError.message, success: "" };
  }

  if (spaceMember) {
    redirect("/dashboard");
  }

  redirect("/welcome");
}
