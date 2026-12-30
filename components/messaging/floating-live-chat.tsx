"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useTranslation } from "@/hooks/use-translation";
import { pusherClient } from "@/lib/pusher";
import { useMessagingStore, type GuestMessage } from "@/store/use-messaging-store";
import { GuestChat } from "./guest-chat";

export function FloatingLiveChat() {
  const { t, t_chat } = useTranslation();
  const { conversationId, addMessage, isGuestDialogOpen, setGuestDialogOpen } = useMessagingStore();
  const newReply = t_chat.toasts.newMessage;
  const liveChat = t.common.messaging.liveChat;

  // Listens on every page, so a reply also reaches a visitor who closed the chat.
  useEffect(() => {
    if (!conversationId) return;
    const channelName = `private-conversation-${conversationId}`;
    pusherClient.subscribe(channelName).bind("new-message", (message: GuestMessage) => {
      addMessage(message);
      if (message.isAdmin && !useMessagingStore.getState().isGuestDialogOpen) {
        toast.info(newReply, { action: { label: liveChat, onClick: () => setGuestDialogOpen(true) } });
      }
    });
    return () => pusherClient.unsubscribe(channelName);
  }, [conversationId, addMessage, setGuestDialogOpen, newReply, liveChat]);

  return (
    <Dialog open={isGuestDialogOpen} onOpenChange={setGuestDialogOpen}>
      <DialogContent
        aria-describedby={undefined}
        className="z-[110] flex h-[80dvh] flex-col gap-0 overflow-hidden p-0 sm:h-[600px] sm:max-w-[450px]"
      >
        <DialogTitle className="px-5 pb-1 pt-5 text-lg">{liveChat}</DialogTitle>
        <GuestChat />
      </DialogContent>
    </Dialog>
  );
}
