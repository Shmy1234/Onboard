import { NextResponse } from "next/server";
import { answerText, aiConfigured, ground } from "@/server/ai/copilot";
import { verifyTurnstile } from "@/server/ai/turnstile";
import { consume, usageFor } from "@/server/ai/usage";
import { getViewer } from "@/server/auth/session";
import { clientIp } from "@/server/http";

const REPOSITORIES = new Set(["sample_repo", "notes_repo"]);

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "sign_in", message: "Sign in to ask the copilot." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { question?: unknown; repository?: unknown; turnstile?: unknown };
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const repository = typeof body.repository === "string" ? body.repository : "";
  if (question.length < 3 || question.length > 500 || !REPOSITORIES.has(repository)) {
    return NextResponse.json({ error: "invalid", message: "Ask a question of 3 to 500 characters about sample_repo or notes_repo." }, { status: 400 });
  }
  const ip = clientIp(request);
  if (viewer.isGuest && !(await verifyTurnstile(typeof body.turnstile === "string" ? body.turnstile : undefined, ip))) {
    return NextResponse.json({ error: "turnstile", message: "Complete the check above, then ask again." }, { status: 403 });
  }
  const consumed = await consume(viewer, ip);
  if (consumed !== "ok") {
    const message = viewer.isGuest
      ? "The guest account has used today's shared questions. Create a free account for 20 questions a day, or open a saved answer in the library."
      : "You have used today's 20 questions. They reset at midnight UTC. Saved answers in your library still work.";
    return NextResponse.json({ error: "cap", message }, { status: 429 });
  }
  const grounding = await ground(repository, question);
  if (!grounding) return NextResponse.json({ error: "missing", message: "The run library is not loaded yet." }, { status: 503 });
  const usage = await usageFor(viewer);
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (value: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
      send({ type: "meta", citations: grounding.citations, runId: grounding.runId, commit: grounding.commit, stub: !aiConfigured(), remaining: usage.remaining });
      try {
        for await (const text of answerText(question, grounding)) send({ type: "delta", text });
      } catch {
        send({ type: "error", message: "The model did not answer. The cited evidence above is still valid; try again in a minute." });
      }
      send({ type: "done" });
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
