import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { GUEST_COOKIE, guestEmail } from "@/lib/guest";
import { pusherServer } from "@/lib/pusher";
import { createSessionToken, readSessionToken, SESSION_SECONDS } from "@/lib/session-token";

const prisma = new PrismaClient();

/** The signed-in user's id, or undefined. */
export async function getSessionUserId() {
  return readSessionToken((await cookies()).get("portfolio_session")?.value);
}

/** Signs the user in, and moves the chat they had as an anonymous visitor to their account. */
export async function startSession(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set("portfolio_session", createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_SECONDS,
    path: "/",
  });

  const token = cookieStore.get(GUEST_COOKIE)?.value;
  if (!token) return;
  try {
    await moveGuestChat(guestEmail(token), userId);
    cookieStore.delete(GUEST_COOKIE);
  } catch (error) {
    // The cookie stays, so the next sign-in tries again.
    console.error("moveGuestChat error:", error);
  }
}

export async function moveGuestChat(from: string, userId: string) {
  const [user, conversation] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true, name: true } }),
    prisma.conversation.findFirst({ where: { email: from } }),
  ]);
  if (!conversation) return;

  const name = user.name || user.email.split("@")[0];
  await prisma.$transaction([
    prisma.message.updateMany({
      where: { conversationId: conversation.id, senderEmail: from },
      data: { senderId: userId, senderEmail: user.email },
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        email: user.email,
        name,
        title: conversation.title?.replace(conversation.name ?? "", () => name).slice(0, 190),
      },
    }),
  ]);
  // An open CMS moves the chat to the other tab. The move itself is done, so a failure here is harmless.
  await pusherServer
    .trigger("private-admin-notifications", "conversation-moved", { conversationId: conversation.id })
    .catch(console.error);
}
