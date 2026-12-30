import { PrismaClient, type Prisma } from "@prisma/client";
import { pusherServer } from "@/lib/pusher";

const prisma = new PrismaClient();

type ChatUser = { id: string; email: string; role: { name: string } };

export const isAdminUser = (user: ChatUser) => user.role.name.toUpperCase() === "ADMIN";

/** The conversations a signed-in user may open: an admin all of them, anyone else their own. */
export const visibleTo = (user: ChatUser): Prisma.ConversationWhereInput =>
  isAdminUser(user)
    ? {}
    : {
        OR: [
          { email: { in: [user.email, user.email.trim().toLowerCase()] } },
          { messages: { some: { senderId: user.id } } },
        ],
      };

export async function canOpenConversation(user: ChatUser, conversationId: string) {
  if (typeof conversationId !== "string" || !conversationId) return false;
  return (await prisma.conversation.count({ where: { AND: [{ id: conversationId }, visibleTo(user)] } })) > 0;
}

/** Saves and broadcasts a message. The caller checks that the sender may write in this conversation. */
export async function saveChatMessage(content: string, conversationId: string, senderEmail: string, senderId?: string) {
  const message = await prisma.message.create({
    data: { content, senderEmail, senderId: senderId ?? null, conversationId, isAdmin: false, status: "SENT" },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          role: { select: { name: true } },
          UserImage: { select: { imageUrl: true } },
        },
      },
    },
  });

  const conversation = await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  const pusherMessage = {
    ...message,
    senderRole: "user",
    sender: {
      name: message.user?.name || conversation.name || message.senderEmail || "Guest",
      imageUrl: message.user?.UserImage?.imageUrl || null,
    },
  };

  // The message is saved, so a failure here must not make the sender send it again.
  await Promise.all([
    pusherServer.trigger(`private-conversation-${conversationId}`, "new-message", pusherMessage),
    pusherServer.trigger("private-admin-notifications", "conversation-updated", {
      conversationId,
      lastMessage: pusherMessage,
    }),
  ]).catch((error) => console.error("Pusher error:", error));

  return message;
}
