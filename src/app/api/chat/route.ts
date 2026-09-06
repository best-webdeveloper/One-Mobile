import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * POST /api/chat — live-chat contact form.
 *
 * Body: { name?, email?, phone?, message }
 * Creates a ChatMessage row (channel "chat") so the store owner can read
 * customer messages from the database. Public endpoint — like a contact
 * form — but validates payload shape/size. The client also keeps a
 * localStorage copy as an offline fallback.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      message?: string;
    };
    const message = (body.message ?? "").trim();
    if (!message || message.length < 2) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }
    if (message.length > 2000) {
      return NextResponse.json({ error: "Message too long" }, { status: 413 });
    }
    const email = (body.email ?? "").trim() || null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    const item = await db.chatMessage.create({
      data: {
        name: (body.name ?? "").trim() || null,
        email,
        phone: (body.phone ?? "").trim() || null,
        message,
        channel: "chat",
      },
    });
    return NextResponse.json({ ok: true, id: item.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
