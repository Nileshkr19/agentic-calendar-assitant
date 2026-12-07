import { Router } from "express";
import { z } from "zod";
import { requireSession } from "../middleware/requireSession";
import {
  deleteUserThread,
  getThreadMessages,
  listUserThreads,
  streamAgentReply,
} from "../services/agent.service";

export const agentRoutes = Router();

const chatSchema = z.object({
  message: z.string().trim().min(1).max(5000),
  threadId: z.uuid(),
});

const threadIdSchema = z.uuid();

const isProviderUnavailable = (error: unknown) => {
  if (!error || typeof error !== "object") return false;

  const candidate = error as {
    statusCode?: unknown;
    data?: { error?: { status?: unknown } };
  };

  return (
    candidate.statusCode === 503 ||
    candidate.data?.error?.status === "UNAVAILABLE"
  );
};

agentRoutes.use(requireSession);

agentRoutes.get("/threads", async (req, res) => {
  try {
    const threads = await listUserThreads(req.auth!.authUserId);
    res.json({ threads, success: true });
  } catch {
    res.status(500).json({ error: "could not fetch threads", success: false });
  }
});

agentRoutes.get("/threads/:threadId", async (req, res) => {
  const parsed = threadIdSchema.safeParse(req.params.threadId);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid threadId", success: false });
  }
  try {
    const messages = await getThreadMessages(req.auth!.authUserId, parsed.data);

    res.json({ threadId: parsed.data, messages, success: true });
  } catch {
    res.status(500).json({ error: "could not fetch thread", success: false });
  }
});

agentRoutes.delete("/threads/:threadId", async (req, res) => {
  const parsed = threadIdSchema.safeParse(req.params.threadId);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid threadId", success: false });
  }

  try {
    const deleted = await deleteUserThread(req.auth!.authUserId, parsed.data);
    if (!deleted) {
      return res.status(404).json({ error: "thread not found", success: false });
    }

    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: "could not delete thread", success: false });
  }
});

agentRoutes.post("/chat", async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ error: "invalid request body", success: false });
  }

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const write = (event: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    await streamAgentReply({
      userId: req.auth!.authUserId,
      authUserId: req.auth!.authUserId,
      threadId: parsed.data.threadId,
      message: parsed.data.message,
      onEvent: write,
    });
  } catch (error: unknown) {
    console.error("Agent stream failed:", error);
    write({
      type: "error",
      message: isProviderUnavailable(error)
        ? "The AI service is temporarily busy. Please try again in a minute."
        : "The assistant could not complete that request. Please try again.",
    });
  } finally {
    res.end();
  }
});
