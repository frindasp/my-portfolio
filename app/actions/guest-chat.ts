"use server";

import { randomUUID } from "crypto";
import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { GUEST_COOKIE, guestEmail } from "@/lib/guest";
import { sendChatMessage } from "./messaging";

const prisma = new PrismaClient();

/** The anonymous visitor's own chat, found only through their cookie. */
export async function getGuestChat() {
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!token) return null;
  return prisma.conversation.findFirst({
    where: { email: guestEmail(token) },
    select: {
      id: true,
      messages: {
        orderBy: { createdAt: "asc" },
        select: { id: true, content: true, isAdmin: true, createdAt: true },
      },
    },
  });
}

export async function sendGuestMessage(content: string, name = "", topic = "") {
  const text = String(content).trim().slice(0, 2000);
  if (!text) return null;

  const cookieStore = await cookies();
  let token = cookieStore.get(GUEST_COOKIE)?.value;
  if (!token) {
    token = randomUUID();
    cookieStore.set(GUEST_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 180 * 24 * 60 * 60,
      path: "/",
    });
  }

  const email = guestEmail(token);
  let conversation = await prisma.conversation.findFirst({ where: { email } });
  if (!conversation) {
    const guestName = String(name).trim().slice(0, 80) || email.split("@")[0];
    const title = [guestName, String(topic).trim().slice(0, 80)].filter(Boolean).join(" — ");
    conversation = await prisma.conversation.create({ data: { email, name: guestName, title } });
  }

  // shortcut: limits one chat, and clearing cookies starts a new one; limit by IP if spam appears.
  const recent = await prisma.message.count({
    where: { conversationId: conversation.id, isAdmin: false, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent >= 20) return null;

  const { message } = await sendChatMessage(text, email, undefined, conversation.id);
  if (!message) return null;
  const { id, isAdmin, createdAt } = message;
  return { conversationId: conversation.id, message: { id, content: message.content, isAdmin, createdAt } };
}
