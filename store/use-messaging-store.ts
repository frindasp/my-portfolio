import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface GuestMessage {
  id: string;
  content: string;
  isAdmin: boolean;
  createdAt: Date | string;
}

const noGuest = {
  conversationId: null as string | null,
  messages: [] as GuestMessage[],
  guestName: "",
  guestTopic: "",
};

type MessagingState = typeof noGuest & {
  unreadCount: number;
  isGuestDialogOpen: boolean;
  setUnreadCount: (count: number) => void;
  setGuestDialogOpen: (open: boolean) => void;
  openGuestChat: (name?: string, topic?: string) => void;
  setGuestChat: (conversationId: string, messages: GuestMessage[]) => void;
  addMessage: (message: GuestMessage) => void;
  clearGuestChat: () => void;
};

export const useMessagingStore = create<MessagingState>()(
  persist(
    (set) => ({
      ...noGuest,
      unreadCount: 0,
      isGuestDialogOpen: false,
      setUnreadCount: (unreadCount) => set({ unreadCount }),
      setGuestDialogOpen: (isGuestDialogOpen) => set({ isGuestDialogOpen }),
      openGuestChat: (guestName = "", guestTopic = "") => set({ guestName, guestTopic, isGuestDialogOpen: true }),
      setGuestChat: (conversationId, messages) => set({ conversationId, messages }),
      addMessage: ({ id, content, isAdmin, createdAt }) =>
        set((state) =>
          state.messages.some((m) => m.id === id)
            ? state
            : { messages: [...state.messages, { id, content, isAdmin, createdAt }] },
        ),
      clearGuestChat: () => set(noGuest),
    }),
    {
      // The anonymous chat stays in this browser until the visitor signs in.
      name: "guest-chat",
      partialize: ({ conversationId, messages }) => ({ conversationId, messages }),
    },
  ),
);
