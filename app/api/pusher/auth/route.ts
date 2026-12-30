import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/app/actions/messaging";
import { canOpenConversation, isAdminUser } from "@/lib/chat";
import { GUEST_COOKIE, guestEmail } from "@/lib/guest";
import { pusherServer } from "@/lib/pusher";

const prisma = new PrismaClient();

async function mayListen(channel: string) {
  const user = await getCurrentUser();
  if (channel === "private-admin-notifications") return !!user && isAdminUser(user);

  const id = /^private-conversation-([\w-]+)$/.exec(channel)?.[1];
  if (!id) return false;
  if (user && (await canOpenConversation(user, id))) return true;

  const guest = (await cookies()).get(GUEST_COOKIE)?.value;
  return !!guest && (await prisma.conversation.count({ where: { id, email: guestEmail(guest) } })) > 0;
}

/** Pusher's client asks here before it joins a private channel. */
export async function POST(req: Request) {
  const form = new URLSearchParams(await req.text());
  const socketId = form.get("socket_id") ?? "";
  const channel = form.get("channel_name") ?? "";
  if (!/^\d+\.\d+$/.test(socketId) || !(await mayListen(channel))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json(pusherServer.authorizeChannel(socketId, channel));
}
