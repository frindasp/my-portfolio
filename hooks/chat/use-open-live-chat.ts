import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/app/actions/messaging";
import { useMessagingStore } from "@/store/use-messaging-store";

/** Opens the dashboard chat for a signed-in user and the anonymous chat for everyone else. */
export function useOpenLiveChat() {
  const router = useRouter();
  const openGuestChat = useMessagingStore((state) => state.openGuestChat);
  return async (name?: string, topic?: string) => {
    if (await getCurrentUser()) router.push("/dashboard/chat");
    else openGuestChat(name, topic);
  };
}
