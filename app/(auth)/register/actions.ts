"use server";

import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error: string;
  success: string;
};

function getValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function registerAction(
  _state: AuthState,
  formData: FormData
): Promise<AuthState> {
  const name = getValue(formData, "name");
  const email = getValue(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!name || !email || !password) {
    return { error: "Fill all fields.", success: "" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
    },
  });

  if (error) {
    return { error: error.message, success: "" };
  }

  return { error: "", success: "Check your email ❤️" };
}
