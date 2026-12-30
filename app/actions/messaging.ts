"use server";

import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { getSessionUserId, startSession } from "@/lib/session";
import { getOrCreateRole } from "@/lib/roles";
import { sendEmail } from "@/lib/email";
import bcrypt from "bcryptjs";
import { logActivity } from "@/lib/activity-log";
import { canOpenConversation, saveChatMessage, visibleTo } from "@/lib/chat";
import { pusherServer } from "@/lib/pusher";

const prisma = new PrismaClient();

/**
 * Logout user
 */
export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("portfolio_session");
  return { success: true };
}

/**
 * Send OTP for email verification / Login
 */
export async function sendVerificationOTP(
  email: string,
): Promise<{ success: boolean; message?: string; error?: string }> {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  try {
    const userRole = await getOrCreateRole("User");
    const user = await prisma.user.findUnique({
      where: { email_roleId: { email, roleId: userRole.id } },
    });

    // Upsert token in VerificationToken model
    await prisma.verificationToken.upsert({
      where: { email_token: { email, token: otp } },
      update: {
        expires,
      },
      create: {
        email,
        token: otp,
        expires,
      },
    });

    return {
      success: true,
      message:
        "Verification code generated. Please contact admin for your code.",
      isRegistered: !!user,
      isContact: false,
    } as any;
  } catch (err) {
    console.error("sendVerificationOTP error:", err);
    return { success: false, error: "Failed to generate verification code" };
  }
}

/**
 * Login with Password
 */
export async function loginWithPassword(email: string, password: string) {
  if (!email || !password)
    return { success: false, error: "Email and password are required" };

  try {
    const userRole = await getOrCreateRole("User");
    const user = await prisma.user.findUnique({
      where: {
        email_roleId: { email, roleId: userRole.id },
      },
      include: { role: true },
    });

    if (!user)
      return { success: false, error: "Account not found or invalid password" };

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return { success: false, error: "Invalid password" };

    // Check for 2FA
    if (user.twoFactorEnabled) {
      return {
        success: true,
        requires2FA: true,
        email: user.email,
        userId: user.id,
      };
    }

    // Set session
    await startSession(user.id);

    // Determine if we should show the MFA Enrollment popup
    let showMfaEnrollment = false;
    const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;
    if (!user.twoFactorEnabled) {
      if (!user.mfaDismissedAt) {
        showMfaEnrollment = true;
      } else {
        const lastDismissedTime = new Date(user.mfaDismissedAt).getTime();
        const elapsed = Date.now() - lastDismissedTime;
        // Show again after 24 hours if 2FA is still inactive
        if (elapsed >= ONE_DAY_IN_MS) {
          showMfaEnrollment = true;
        }
      }
    }

    await logActivity({
      userId: user.id,
      action: "LOGIN",
      description: "Login dari modul messaging berhasil.",
      route: "/login",
      method: "SERVER_ACTION",
    });

    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
        showMfaEnrollment,
      },
    };
  } catch (error) {
    console.error("Login Password error:", error);
    return { success: false, error: "Something went wrong" };
  }
}

/**
 * Verify OTP and Register/Login
 */
export async function verifyOTPAndLogin(
  email: string,
  token: string,
  password?: string,
  name?: string,
) {
  const verification = await prisma.verificationToken.findUnique({
    where: { email_token: { email, token } },
  });

  if (!verification || verification.expires < new Date()) {
    return { success: false, error: "Invalid or expired OTP" };
  }

  // Delete token after successful use
  await prisma.verificationToken.delete({
    where: { id: verification.id },
  });

  const userRole = await getOrCreateRole("User");

  // If password provided, it's a registration or update
  let user;
  if (password) {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    user = await prisma.user.upsert({
      where: {
        email_roleId: { email, roleId: userRole.id },
      },
      update: {
        password: hashedPassword,
        name: name || undefined,
      },
      create: {
        email,
        password: hashedPassword,
        roleId: userRole.id,
        name: name || null,
        updatedAt: new Date(),
      },
      include: { role: true },
    });
  } else {
    // Just find existing user
    user = await prisma.user.findUnique({
      where: {
        email_roleId: { email, roleId: userRole.id },
      },
      include: { role: true },
    });
  }

  if (!user) {
    return {
      success: false,
      error: "User not found. Please register first.",
    };
  }

  // --- AUTO MERGING LOGIC ---
  // Claim any guest messages sent with this email previously
  try {
    await (prisma.message.updateMany as any)({
      where: {
        senderEmail: email,
        senderId: null, // Only claim unclaimed ones
      },
      data: {
        senderId: user.id,
      },
    });

    console.log(`Auto-merged messages for ${email}`);
  } catch (mergeError) {
    console.error("Auto-merge failed:", mergeError);
  }
  // --------------------------

  // Set session
  await startSession(user.id);

  await logActivity({
    userId: user.id,
    action: "LOGIN_OTP",
    description: "Login/registrasi OTP dari messaging berhasil.",
    route: "/login",
    method: "SERVER_ACTION",
  });

  return {
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
    },
  };
}

/**
 * Forgot Password (Sends OTP for reset)
 */
export async function forgotPassword(email: string) {
  const userRole = await getOrCreateRole("User");
  const user = await prisma.user.findFirst({
    where: { email, roleId: userRole.id },
  });
  if (!user) return { success: false, error: "User not found" };

  const res = await sendVerificationOTP(email);
  return res;
}

/**
 * Reset Password using OTP
 */
export async function resetPassword(
  email: string,
  token: string,
  newPw: string,
) {
  const verification = await prisma.verificationToken.findUnique({
    where: { email_token: { email, token } },
  });

  if (!verification || verification.expires < new Date()) {
    return { success: false, error: "Invalid or expired OTP" };
  }

  const userRole = await getOrCreateRole("User");
  const hashedPassword = await bcrypt.hash(newPw, 10);
  await prisma.user.updateMany({
    where: { email, roleId: userRole.id },
    data: { password: hashedPassword },
  });

  await prisma.verificationToken.delete({ where: { id: verification.id } });

  const updatedUsers = await prisma.user.findMany({
    where: { email, roleId: userRole.id },
    select: { id: true },
  });

  for (const updatedUser of updatedUsers) {
    await logActivity({
      userId: updatedUser.id,
      action: "PASSWORD_CHANGED",
      description: "Password diubah dari modul messaging.",
      route: "/login",
      method: "SERVER_ACTION",
    });
  }

  return { success: true };
}

/**
 * Get current authenticated user
 */
export async function getCurrentUser() {
  const userId = await getSessionUserId();
  if (!userId) return null;

  try {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, UserImage: true },
    });
  } catch (error) {
    return null;
  }
}

/** The signed-in user, or null when they may not open this conversation. */
async function getConversationUser(conversationId: string) {
  const user = await getCurrentUser();
  return user && (await canOpenConversation(user, conversationId)) ? user : null;
}

/**
 * Fetch the messages of a conversation the signed-in user may open.
 */
export async function getMessages(conversationId: string) {
  try {
    if (!(await getConversationUser(conversationId))) return [];

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            role: { select: { name: true } },
            UserImage: { select: { imageUrl: true } }
          }
        },
        conversation: { select: { adminAlias: true, userAlias: true } }
      },
    });

    // Fallback: If an admin message has no senderId/user attached, find the admin user by senderEmail
    const adminEmailsToLookup = Array.from(
      new Set(
        messages
          .filter(m => m.isAdmin && !m.user && m.senderEmail)
          .map(m => m.senderEmail as string)
      )
    );

    if (adminEmailsToLookup.length > 0) {
      const fallbackAdmins = await prisma.user.findMany({
        where: {
          email: { in: adminEmailsToLookup },
          role: { name: { in: ["ADMIN", "Admin"] } }
        },
        select: {
          name: true,
          email: true,
          role: { select: { name: true } },
          UserImage: { select: { imageUrl: true } }
        }
      });
      const adminMap = new Map<string, any>();
      for (const a of fallbackAdmins) {
        adminMap.set(a.email, a);
      }
      return messages.map(m => {
        if (m.isAdmin && !m.user && m.senderEmail && adminMap.has(m.senderEmail)) {
          return { ...m, user: adminMap.get(m.senderEmail) };
        }
        return m;
      });
    }

    return messages;
  } catch (err) {
    console.error("getMessages error:", err);
    return [];
  }
}

/**
 * Create a new conversation
 */
export async function createConversation(title: string) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  try {
    const conversation = await prisma.conversation.create({
      data: {
        email: user.email,
        name: user.name || user.email.split("@")[0],
        title,
      }
    });
    return { success: true, conversation };
  } catch (error) {
    return { success: false, error: "Failed to create conversation" };
  }
}

/**
 * Send a chat message as the signed-in user
 */
export async function sendChatMessage(content: string, conversationId: string) {
  if (!content.trim()) return { success: false, error: "Content is required" };

  try {
    const user = await getConversationUser(conversationId);
    if (!user) return { success: false, error: "Unauthorized" };
    return { success: true, message: await saveChatMessage(content, conversationId, user.email, user.id) };
  } catch (error) {
    console.error("sendChatMessage error:", error);
    return { success: false, error: "Failed to send message" };
  }
}

/**
 * Get all conversations for a user
 */
export async function getConversations() {
  const user = await getCurrentUser();
  if (!user) return [];

  const conversations = await prisma.conversation.findMany({
    where: visibleTo(user),
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  // Fetch states for this user
  const states = await prisma.conversationReadState.findMany({
    where: {
      conversationId: { in: conversations.map(c => c.id) },
      userId: user.id,
    },
  });

  const stateMap = states.reduce((acc: any, s: any) => {
    acc[s.conversationId] = s;
    return acc;
  }, {});

  return conversations.map(conv => ({
    ...conv,
    lastMessage: conv.messages?.[0],
    userState: stateMap[conv.id] || {
      isRead: true,
      isPinned: false,
      isArchived: false,
      isFavorite: false,
      isMuted: false,
    },
  }));
}

export async function updateConversationAlias(conversationId: string, userAlias: string, adminAlias: string) {
  try {
    if (!(await getConversationUser(conversationId))) return { success: false };
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { userAlias, adminAlias }
    });
    return { success: true };
  } catch (error) {
    return { success: false };
  }
}

export async function getUnreadConversationCounts() {
  const user = await getCurrentUser();
  if (!user) return {};
  const email = user.email.trim().toLowerCase();

  const allConversations = await prisma.conversation.findMany({
    where: {
      OR: [
        { email },
        { messages: { some: { senderEmail: email } } }
      ]
    },
    select: {
      id: true,
    }
  });

  const convIds = allConversations.map(c => c.id);
  
  const readStates = await prisma.conversationReadState.findMany({
    where: {
      conversationId: { in: convIds },
      userId: user.id,
    }
  });

  const readStateMap = readStates.reduce<Record<string, { lastReadAt: Date, isRead: boolean }>>((acc, s) => {
    acc[s.conversationId] = { lastReadAt: s.lastReadAt, isRead: s.isRead };
    return acc;
  }, {});

  const unreadMap: Record<string, number> = {};

  for (const convId of convIds) {
    const state = readStateMap[convId] || { lastReadAt: new Date(0), isRead: true };
    const count = await prisma.message.count({
      where: {
        conversationId: convId,
        isAdmin: true,
        createdAt: { gt: state.lastReadAt }
      }
    });

    if (count > 0) {
      unreadMap[convId] = count;
    } else if (!state.isRead) {
      unreadMap[convId] = -1;
    }
  }

  return unreadMap;
}

export async function markConversationAsRead(conversationId: string) {
  const user = await getConversationUser(conversationId);
  if (!user) return { success: false };

  await prisma.conversationReadState.upsert({
    where: {
      conversationId_userId: {
        conversationId,
        userId: user.id,
      }
    },
    update: { 
      lastReadAt: new Date(),
      isRead: true,
    },
    create: {
      conversationId,
      userId: user.id,
      lastReadAt: new Date(),
      isRead: true,
    }
  });

  // Also update all admin messages in this conversation to READ
  await prisma.message.updateMany({
    where: { 
      conversationId, 
      isAdmin: true, // User marks Admin messages as read
      status: { not: 'READ' } 
    },
    data: { status: 'READ', isRead: true }
  });

  // Trigger Pusher notification for the admin
  await pusherServer.trigger(`private-conversation-${conversationId}`, "conversation-status-updated", {
    conversationId,
    status: "READ",
  }).catch((error: unknown) => console.error("Pusher error:", error));

  return { success: true };
}

export async function toggleConversationReadStatus(conversationId: string, isRead: boolean) {
  const user = await getConversationUser(conversationId);
  if (!user) return { success: false };

  await prisma.conversationReadState.upsert({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    update: { isRead },
    create: { conversationId, userId: user.id, isRead },
  });
  return { success: true };
}

export async function toggleConversationPinnedStatus(conversationId: string, isPinned: boolean) {
  const user = await getConversationUser(conversationId);
  if (!user) return { success: false };

  await prisma.conversationReadState.upsert({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    update: { isPinned },
    create: { conversationId, userId: user.id, isPinned },
  });
  return { success: true };
}

export async function toggleConversationFavoriteStatus(conversationId: string, isFavorite: boolean) {
  const user = await getConversationUser(conversationId);
  if (!user) return { success: false };

  await prisma.conversationReadState.upsert({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    update: { isFavorite },
    create: { conversationId, userId: user.id, isFavorite },
  });
  return { success: true };
}

export async function toggleConversationArchivedStatus(conversationId: string, isArchived: boolean) {
  const user = await getConversationUser(conversationId);
  if (!user) return { success: false };

  await prisma.conversationReadState.upsert({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    update: { isArchived },
    create: { conversationId, userId: user.id, isArchived },
  });
  return { success: true };
}

export async function toggleConversationMutedStatus(conversationId: string, isMuted: boolean) {
  const user = await getConversationUser(conversationId);
  if (!user) return { success: false };

  await prisma.conversationReadState.upsert({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    update: { isMuted },
    create: { conversationId, userId: user.id, isMuted },
  });
  return { success: true };
}

export async function clearConversationMessages(conversationId: string) {
  try {
    if (!(await getConversationUser(conversationId))) return { success: false };
    await prisma.message.deleteMany({
      where: { conversationId }
    });
    return { success: true };
  } catch (error) {
    return { success: false };
  }
}

export async function deleteConversation(conversationId: string) {
  try {
    if (!(await getConversationUser(conversationId))) return { success: false };
    await prisma.conversationReadState.deleteMany({
      where: { conversationId }
    });
    await prisma.message.deleteMany({
      where: { conversationId }
    });
    await prisma.conversation.delete({
      where: { id: conversationId }
    });
    return { success: true };
  } catch (error) {
    return { success: false };
  }
}

export async function updateUserStatus(isOnline: boolean) {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false };

    const lastSeen = new Date();
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline, lastSeen }
    });

    await pusherServer.trigger("private-user-status", "status-changed", {
      userId: user.id,
      email: user.email,
      isOnline,
      lastSeen: lastSeen.toISOString(),
    });

    return { success: true };
  } catch (error) {
    return { success: false };
  }
}

/**
 * Login or register with Google OAuth ID token / credential
 */
export async function loginWithGoogle(credential: string) {
  if (!credential) {
    return { success: false, error: "Google credential is required" };
  }

  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`
    );

    if (!verifyRes.ok) {
      return { success: false, error: "Invalid Google credential" };
    }

    const payload = await verifyRes.json();
    const googleEmail = payload.email;
    const googleName = payload.name || googleEmail?.split("@")[0] || "User";
    const googlePicture = payload.picture;

    if (!googleEmail) {
      return { success: false, error: "Email not provided by Google account" };
    }

    const userRole = await getOrCreateRole("User");

    // Cari user berdasarkan email dan role User
    let user = await prisma.user.findUnique({
      where: {
        email_roleId: { email: googleEmail, roleId: userRole.id },
      },
      include: { role: true, UserImage: true },
    });

    if (!user) {
      // Auto-register pengguna baru
      const randomPassword = await bcrypt.hash(
        Math.random().toString(36).substring(2) + Date.now().toString(36),
        10
      );

      user = await prisma.user.create({
        data: {
          email: googleEmail,
          name: googleName,
          password: randomPassword,
          roleId: userRole.id,
        },
        include: { role: true, UserImage: true },
      });
    }

    // Jika user belum memiliki UserImage dan Google menyediakan picture, simpan otomatis
    if (!user.UserImage && googlePicture) {
      await prisma.userImage.create({
        data: {
          id: `usr-img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          userId: user.id,
          imageUrl: googlePicture,
          source: "google",
        },
      });
    }

    // Set portfolio_session cookie
    await startSession(user.id);

    await logActivity({
      userId: user.id,
      action: "LOGIN",
      description: "Login dengan Google berhasil.",
      route: "/login",
      method: "SERVER_ACTION",
    });

    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
      },
    };
  } catch (error) {
    console.error("loginWithGoogle error:", error);
    return { success: false, error: "Failed to authenticate with Google" };
  }
}
