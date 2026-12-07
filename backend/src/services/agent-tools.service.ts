import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import {
  cancelMeeting,
  checkCalendarBusy,
  createMeeting,
  listUpcomingMeetings,
  rescheduleMeeting,
} from "./calendar.service";

export const createCalendarTools = (authUserId: string) => {
  return {
    listUpcomingMeetings: createTool({
      id: "listUpcomingMeetings",
      description:
        "List Google Calendar events. Set todayOnly=true for today's agenda only.",
      inputSchema: z.object({
        maxResults: z.number().int().min(1).max(20).optional(),
        todayOnly: z
          .boolean()
          .optional()
          .describe("If true, only return events for today."),
        timeZone: z
          .string()
          .min(1)
          .describe("The user's IANA timezone from working memory, e.g. Asia/Kolkata."),
      }),
      execute: async ({ maxResults, todayOnly, timeZone }) => {
        return await listUpcomingMeetings({
          authUserId,
          maxResults: maxResults ?? 10,
          todayOnly: todayOnly ?? false,
          timeZone,
        });
      },
    }),

    checkCalendarBusy: createTool({
      id: "checkCalendarBusy",
      description:
        "Check the user's calendar for a time range. Returns the busy intervals that overlap the requested range; an empty list means the user is free.",
      inputSchema: z.object({
        startIso: z.string().describe("The start time in ISO format."),
        endIso: z.string().describe("The end time in ISO format."),
        timeZone: z
          .string()
          .min(1)
          .describe("The user's IANA timezone from working memory, e.g. Asia/Kolkata."),
      }),
      execute: async ({ startIso, endIso, timeZone }) => {
        return await checkCalendarBusy({
          authUserId,
          startIso,
          endIso,
          timeZone,
        });
      },
    }),

    createMeeting: createTool({
      id: "createMeeting",
      description:
        "Create a Google Calendar event. Adds a Google Meet link by default. Emails invitees when attendeeEmails are set",
      inputSchema: z.object({
        title: z.string().min(1).describe("The title of the meeting."),
        startIso: z.string().describe("The start time in ISO format."),
        endIso: z.string().describe("The end time in ISO format."),
        timeZone: z
          .string()
          .min(1)
          .describe("The user's IANA timezone from working memory, e.g. Asia/Kolkata."),
        attendeeEmails: z
          .array(z.string())
          .optional()
          .describe("Intvite these emails. Google send calendar invites"),
        description: z.string().optional(),
        addGoogleMeet: z
          .boolean()
          .optional()
          .describe("Default true. Set false to skip Google Meet link"),
      }),
      execute: async (input) => {
        return await createMeeting({
          authUserId,
          ...input,
        });
      },
    }),

    rescheduleMeeting: createTool({
      id: "rescheduleMeeting",
      description:
        "Move an existing event to a new start/end time and email invitees.",
      inputSchema: z.object({
        eventId: z.string().min(1),
        startIso: z.string().describe("The new start time in ISO format."),
        endIso: z.string().describe("The new end time in ISO format."),
        timeZone: z
          .string()
          .min(1)
          .describe("The user's IANA timezone from working memory, e.g. Asia/Kolkata."),
      }),
      execute: async (input) => {
        return await rescheduleMeeting({
          authUserId,
          ...input,
        });
      },
    }),

    cancelMeeting: createTool({
      id: "cancelMeeting",
      description:
        "Cancel a Google Calendar event by id and email attendees about the cancellation.",
      inputSchema: z.object({
        eventId: z.string().min(1),
      }),
      execute: async (input) => {
        return await cancelMeeting({
          authUserId,
          ...input,
        });
      },
    }),
  };
};
