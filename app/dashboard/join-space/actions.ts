"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type JoinSpaceState = {
  error: string;
  success: string;
};

function getValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function normalizeInviteCode(value: string) {
  return value.trim().toUpperCase();
}

export async function joinSpaceAction(
  _state: JoinSpaceState,
  formData: FormData
): Promise<JoinSpaceState> {
  const inviteCode = normalizeInviteCode(getValue(formData, "invite_code"));

  if (!/^LOVE-[A-Z0-9]{6}$/.test(inviteCode)) {
    return { error: "Use code like LOVE-X82KQ1.", success: "" };
  }

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return { error: "Sign in first.", success: "" };
  }

  const { error } = await supabase.rpc("join_space", {
    p_invite_code: inviteCode,
  });

  if (error) {
    const message = error.message.toLowerCase();

    if (message.includes("already joined")) {
      redirect("/dashboard");
    }

    if (message.includes("invalid invite code")) {
      return { error: "Invalid code.", success: "" };
    }

    return { error: error.message, success: "" };
  }

  redirect("/dashboard");
}
