import { Agent } from "@mastra/core/agent";
import { createAgentMemory } from "../config/memory.js";
import { getAgentInstructions } from "../config/agent-instructions.js";
import { createCalendarTools } from "./agent-tools.service.js";

export type AgentEvent = {
  type: "started" | "progress" | "token" | "completed" | "error";
  message?: string;
  token?: string;
};

export type StreamAgentReplyInput = {
  userId: string;
  authUserId: string;
  threadId: string;
  message: string;
  onEvent: (event: AgentEvent) => void;
};

export type ThreadSummary = {
  id: string;
  title: string;
  updatedAt: string;
};

export type ThreadMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
};

const TOOL_PROGRESS_MESSAGES: Record<string, string> = {
  listUpcomingMeetings: "Checking your upcoming meetings...",
  checkCalendarBusy: "Checking your availability...",
  createMeeting: "Scheduling your meeting...",
  rescheduleMeeting: "Rescheduling your meeting...",
  cancelMeeting: "Canceling your meeting...",
};

function getToolProgressMessage(toolName: string): string {
  return TOOL_PROGRESS_MESSAGES[toolName] ?? "Working on your request...";
}

function modelName(): `google/${string}` {
  const configuredModel =
    process.env.GEMINI_MODEL_NAME ?? "gemini-3.5-flash-lite";
  return `google/${configuredModel.replace(/^google\//, "")}`;
}

function googleThinkingConfig(modelId: string) {
  if (/gemini-[3-9]|gemini-flash(?:-lite)?-latest/i.test(modelId)) {
    return { thinkingLevel: "minimal" as const };
  }
  if (/gemini-2\.5-pro/i.test(modelId)) {
    return { thinkingBudget: 128 };
  }
  return { thinkingBudget: 0 };
}

function messageText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (!content || typeof content !== "object") return "";

  const record = content as {
    content?: unknown;
    parts?: Array<{ type?: string; text?: string }>;
  };

  if (typeof record.content === "string" && record.content.trim()) {
    return record.content.trim();
  }

  if (!Array.isArray(record.parts)) return "";
  return record.parts
    .filter((part) => part.type === "text" && typeof part.text === "string")
    .map((part) => part.text!.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

export async function listUserThreads(
  authUserId: string,
): Promise<ThreadSummary[]> {
  const memory = createAgentMemory();

  const result = await memory.listThreads({
    filter: { resourceId: authUserId },
    perPage: 30,
    orderBy: { field: "updatedAt", direction: "DESC" },
  });

  return Promise.all(
    result.threads.map(async (thread) => {
      let title = thread.title?.trim();

      if (!title || title === "Untitled Chat") {
        const recalledMemoryData = await memory.recall({
          threadId: thread.id,
          resourceId: authUserId,
          perPage: false,
        });
        const firstUserMessage = recalledMemoryData.messages.find(
          (message) => message.role === "user",
        );
        const messageTitle = firstUserMessage
          ? messageText(firstUserMessage.content).slice(0, 80)
          : "";

        if (messageTitle) {
          title = messageTitle;
          await memory.updateThread({
            id: thread.id,
            title,
            metadata: thread.metadata ?? {},
          });
        }
      }

      return {
        id: thread.id,
        title: title || "Untitled Chat",
        updatedAt:
          thread.updatedAt instanceof Date
            ? thread.updatedAt.toISOString()
            : String(thread.updatedAt),
      };
    }),
  );
}

export async function getThreadMessages(
  authUserId: string,
  threadId: string,
): Promise<ThreadMessage[]> {
  const memory = createAgentMemory();

  const thread = await memory.getThreadById({
    threadId,
    resourceId: authUserId,
  });

  if (!thread || thread.resourceId !== authUserId) {
    throw new Error("Thread not found");
  }

  const recalledMemoryData = await memory.recall({
    threadId,
    resourceId: authUserId,
    perPage: false,
  });

  const messages: ThreadMessage[] = [];

  for (const message of recalledMemoryData.messages) {
    const content = messageText(message.content);

    if (!content) {
      continue;
    }

    const role: ThreadMessage["role"] =
      message.role === "user" || message.role === "assistant"
        ? message.role
        : "system";

    messages.push({
      id: message.id,
      role,
      content,
    });
  }

  return messages;
}

export async function deleteUserThread(
  authUserId: string,
  threadId: string,
): Promise<boolean> {
  const memory = createAgentMemory();
  const thread = await memory.getThreadById({ threadId, resourceId: authUserId });

  if (!thread || thread.resourceId !== authUserId) return false;

  await memory.deleteThread(threadId);
  return true;
}

export async function streamAgentReply(input: StreamAgentReplyInput) {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not set in the environment variables.");
  }

  const startedAt = performance.now();
  const activeModel = modelName();
  let streamInitMs: number | null = null;
  let firstReasoningMs: number | null = null;
  let firstTokenMs: number | null = null;
  let usageSummary = "";
  const toolStartTimes = new Map<string, number>();
  const toolTimings: string[] = [];
  let status: "completed" | "failed" = "failed";

  input.onEvent({
    type: "started",
    message: "Agent is planning",
  });

  try {
    const memory = createAgentMemory();

    const agent = new Agent({
      id: "metting-assistant",
      name: "Meeting Assitant",
      maxRetries: 2,
      instructions: getAgentInstructions(),
      model: {
        id: activeModel,
        apiKey: process.env.API_KEY,
      },
      tools: createCalendarTools(input.authUserId),
      memory,
    });

    const result = await agent.stream(input.message, {
      memory: {
        resource: input.authUserId,
        thread: input.threadId,
      },
      providerOptions: {
        google: {
          thinkingConfig: googleThinkingConfig(activeModel),
        },
      },
    });
    streamInitMs = Math.round(performance.now() - startedAt);

    for await (const chunk of result.fullStream) {
      if (chunk.type === "error") {
        const error = chunk.payload.error;
        throw error instanceof Error ? error : new Error(String(error));
      }

      if (chunk.type === "reasoning-delta") {
        if (firstReasoningMs === null) {
          firstReasoningMs = Math.round(performance.now() - startedAt);
        }
        continue;
      }

      if (chunk.type === "finish") {
        const usage = chunk.payload.output.usage;
        const reasoningTokens = usage.reasoningTokens;
        const outputTokens = usage.outputTokens;
        const inputTokens = usage.inputTokens;
        const parts: string[] = [];
        if (typeof inputTokens === "number") parts.push(`in=${inputTokens}`);
        if (typeof outputTokens === "number") parts.push(`out=${outputTokens}`);
        if (typeof reasoningTokens === "number") {
          parts.push(`reasoning=${reasoningTokens}`);
        }
        if (parts.length > 0) {
          usageSummary = ` tokens(${parts.join(",")})`;
        }
        continue;
      }

      if (chunk.type === "tool-call") {
        toolStartTimes.set(chunk.payload.toolCallId, performance.now());
        input.onEvent({
          type: "progress",
          message: getToolProgressMessage(chunk.payload.toolName),
        });

        continue;
      }

      if (chunk.type === "tool-result" || chunk.type === "tool-error") {
        const toolStart = toolStartTimes.get(chunk.payload.toolCallId);
        const offsetMs = toolStart
          ? Math.round(toolStart - startedAt)
          : Math.round(performance.now() - startedAt);
        const toolDurationMs = toolStart
          ? Math.round(performance.now() - toolStart)
          : 0;
        toolTimings.push(
          `${chunk.payload.toolName}@${offsetMs}ms(${toolDurationMs}ms)`,
        );
        toolStartTimes.delete(chunk.payload.toolCallId);

        continue;
      }

      if (chunk.type === "text-delta") {
        const text = chunk.payload.text;

        if (text) {
          if (firstTokenMs === null) {
            firstTokenMs = Math.round(performance.now() - startedAt);
          }

          input.onEvent({
            type: "token",
            token: text,
          });
        }
      }
    }

    // streaming finsihes

    const thread = await memory.getThreadById({
      threadId: input.threadId,
      resourceId: input.authUserId,
    });

    if (thread && !thread.title?.trim()) {
      await memory.updateThread({
        id: thread.id,
        title: input.message.slice(0, 80),
        metadata: thread.metadata ?? {},
      });
    }

    input.onEvent({
      type: "completed",
      message: "done",
    });

    status = "completed";
  } finally {
    const durationMs = Math.round(performance.now() - startedAt);
    const durationSec = (durationMs / 1000).toFixed(2);

    console.log(
      `[agent] thread=${input.threadId} model=${activeModel} status=${status} duration=${durationSec}s (${durationMs}ms)` +
        (streamInitMs !== null ? ` streamInit=${streamInitMs}ms` : "") +
        (firstReasoningMs !== null ? ` firstReasoning=${firstReasoningMs}ms` : "") +
        (firstTokenMs !== null ? ` firstToken=${firstTokenMs}ms` : "") +
        usageSummary +
        ` tools=${toolTimings.length > 0 ? toolTimings.join(",") : "none"}`,
    );
  }
}
