"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { getGuestChat, sendGuestMessage } from "@/app/actions/guest-chat";
import { Button } from "@/components/ui/button";
import { DateHover } from "@/components/ui/date-hover";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { useMessagingStore } from "@/store/use-messaging-store";

export function GuestChat() {
  const { t_chat } = useTranslation();
  const { conversationId, messages, guestName, guestTopic, setGuestChat, addMessage, setGuestDialogOpen } =
    useMessagingStore();
  // A first message to edit, from what was filled in at the footer.
  const [content, setContent] = useState(() => {
    if (messages.length > 0 && !guestTopic) return "";
    const { named, unnamed, topic } = t_chat.opener;
    const greeting = guestName.trim() ? named.replace("{name}", () => guestName.trim()) : unnamed;
    const about = guestTopic && topic.replace("{topic}", () => guestTopic[0].toLowerCase() + guestTopic.slice(1));
    return greeting + about;
  });
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Replies sent while the site was closed are only in the database.
  useEffect(() => {
    getGuestChat()
      .then((chat) => chat && setGuestChat(chat.id, chat.messages))
      .catch(console.error);
  }, [setGuestChat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!content.trim() || sending) return;
    setSending(true);
    try {
      const sent = await sendGuestMessage(content, guestName, guestTopic);
      if (!sent) throw new Error("Message refused");
      if (sent.conversationId !== conversationId) setGuestChat(sent.conversationId, [sent.message]);
      else addMessage(sent.message);
      setContent("");
    } catch {
      toast.error(t_chat.toasts.sendFailed);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <p className="border-b px-5 pb-3 text-xs text-muted-foreground">
        {t_chat.status.guestPrefix}{" "}
        <Link
          href="/login?callbackUrl=/dashboard/chat"
          onClick={() => setGuestDialogOpen(false)}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {t_chat.status.loginRegister}
        </Link>{" "}
        {t_chat.status.guestSuffix}
      </p>
      <div role="log" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-5">
        {messages.length === 0 && (
          <p className="m-auto text-center text-sm text-muted-foreground">{t_chat.status.typeBelowPrompt}</p>
        )}
        {messages.map((message) => (
          <div key={message.id} className={cn("max-w-[80%]", message.isAdmin ? "self-start" : "self-end text-right")}>
            <p
              className={cn(
                "whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-left text-sm",
                message.isAdmin ? "bg-muted text-foreground" : "bg-brand text-brand-foreground",
              )}
            >
              {message.content}
            </p>
            <span className="mt-1 inline-block text-[11px] text-muted-foreground">
              <DateHover date={message.createdAt}>
                {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </DateHover>
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t p-4">
        <Input
          autoFocus
          value={content}
          maxLength={2000}
          onChange={(event) => setContent(event.target.value)}
          placeholder={t_chat.placeholders.typeMessage}
          aria-label={t_chat.placeholders.typeMessage}
          className="h-11 rounded-full px-4"
        />
        <Button
          type="submit"
          size="icon"
          aria-label={t_chat.actions.send}
          disabled={!content.trim() || sending}
          className="h-11 w-11 shrink-0 rounded-full"
        >
          {sending ? <Loader2 className="animate-spin" /> : <Send />}
        </Button>
      </form>
    </>
  );
}
