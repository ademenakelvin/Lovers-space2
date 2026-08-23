"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

type Message = {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
};

type User = {
  id: string;
  name: string;
};

type Partner = {
  id: string;
  name: string;
};

type Props = {
  spaceId: string;
  inviteCode: string;
  relationshipStart: string | null;
  user: User;
  partner: Partner;
  initialMessages: Message[];
};

const loveQuote = "Small messages, big heart.";

function timeLabel(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  if (!Number.isFinite(diff) || diff < 60_000) return "now";

  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  return `${days}d`;
}

function formatTimer(startedAt: string | null) {
  if (!startedAt) return "Set start date";

  const start = new Date(startedAt);
  if (Number.isNaN(start.getTime())) return "Set start date";

  const elapsed = Math.max(0, Date.now() - start.getTime());
  const totalSeconds = Math.floor(elapsed / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}

export default function ChatRoom({
  spaceId,
  inviteCode,
  relationshipStart,
  user,
  partner,
  initialMessages,
}: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const channel = supabase
      .channel(`messages:${spaceId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `space_id=eq.${spaceId}`,
        },
        (payload) => {
          const nextMessage = payload.new as Message;
          setMessages((current) =>
            current.some((item) => item.id === nextMessage.id) ? current : [...current, nextMessage]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [spaceId, supabase]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const timer = formatTimer(relationshipStart);

  const sendMessage = () => {
    const message = draft.trim();
    if (!message || pending) return;

    startTransition(async () => {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          space_id: spaceId,
          sender_id: user.id,
          message,
        })
        .select("id, sender_id, message, created_at")
        .single();

      if (error || !data) return;

      setMessages((current) =>
        current.some((item) => item.id === data.id) ? current : [...current, data as Message]
      );
      setDraft("");
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
        <CardHeader className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Shared chat</p>
          <CardTitle className="text-3xl tracking-tight sm:text-4xl">Chat</CardTitle>
          <CardDescription className="text-base">
            Invite code {inviteCode} · {timer}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
            {messages.length ? (
              messages.map((message) => {
                const mine = message.sender_id === user.id;
                const sender = mine ? user.name : message.sender_id === partner.id ? partner.name : "Love note";

                return (
                  <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-3xl px-4 py-3 shadow-sm ${mine ? "bg-pink-500 text-white" : "bg-pink-50 text-foreground dark:bg-white/5"}`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] uppercase tracking-[0.24em] opacity-80">
                        <span>{sender}</span>
                        <span>{timeLabel(message.created_at)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{message.message}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-pink-200/70 p-6 text-sm text-muted-foreground">
                No messages yet. Start the first note.
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="space-y-3 rounded-3xl border border-pink-100/70 bg-pink-50/60 p-4 dark:border-white/10 dark:bg-white/5">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Write something sweet..."
              className="min-h-28 resize-none rounded-2xl bg-white/80 dark:bg-black/20"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">Press send when ready.</p>
              <Button onClick={sendMessage} disabled={pending || !draft.trim()} className="rounded-full px-5">
                {pending ? "Sending..." : "Send"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-pink-200/60 bg-white/90 shadow-xl shadow-pink-500/10 backdrop-blur dark:bg-zinc-950/80">
        <CardHeader className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-pink-500">Love note</p>
          <CardTitle className="text-2xl">Tiny reminder</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <blockquote className="text-lg leading-8 text-foreground">“{loveQuote}”</blockquote>
          <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">You</p>
            <p className="mt-2 text-base font-medium">{user.name}</p>
          </div>
          <div className="rounded-2xl border border-pink-100/70 bg-pink-50/70 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Partner</p>
            <p className="mt-2 text-base font-medium">{partner.name}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Live updates on. New messages appear here without refresh.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
