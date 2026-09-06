import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * POST /api/subscribe — newsletter signup.
 *
 * Body: { email: string, name?: string }
 * Upserts a Subscriber row (keyed by the unique email). Repeated
 * subscriptions are idempotent — the row is re-activated if it was
 * disabled and `updatedAt` refreshes. No password: subscribing is a
 * public action, and the endpoint only ever writes Subscriber rows.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; name?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    const name = (body.name ?? "").trim() || null;
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }
    await db.subscriber.upsert({
      where: { email },
      update: { active: true, name },
      create: { email, name, source: "footer" },
    });
    return NextResponse.json({ ok: true, email });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to subscribe";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
