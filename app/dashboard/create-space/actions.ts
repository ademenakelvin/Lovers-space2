"use server";

import { randomInt } from "crypto";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type CreateSpaceState = {
  error: string;
};

const inviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function getValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function generateInviteCode() {
  let code = "LOVE-";

  for (let index = 0; index < 6; index += 1) {
    code += inviteAlphabet[randomInt(inviteAlphabet.length)];
  }

  return code;
}

export async function createSpaceAction(
  _state: CreateSpaceState,
  formData: FormData
): Promise<CreateSpaceState> {
  const relationshipStart = getValue(formData, "relationship_start");

  if (!relationshipStart) {
    return { error: "Pick relationship start date." };
  }

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return { error: "Sign in first." };
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const inviteCode = generateInviteCode();
    const { error } = await supabase.rpc("create_space", {
      p_invite_code: inviteCode,
      p_relationship_start: relationshipStart,
    });

    if (!error) {
      redirect("/dashboard");
    }

    if (error.code === "23505" || error.message.toLowerCase().includes("unique")) {
      continue;
    }

    return { error: error.message };
  }

  return { error: "Try again." };
}
