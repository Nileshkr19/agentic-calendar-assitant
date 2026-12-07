import { google } from "googleapis";
import { randomUUID } from "node:crypto";
import { getCalendarAccessToken } from "./token.service";

const calendarClient = async (accessToken: string) => {
  const auth = new google.auth.OAuth2();

  auth.setCredentials({ access_token: accessToken });

  return google.calendar({ version: "v3", auth });
};

const calendarForUser = async (authUserId: string) => {
  const accessToken = await getCalendarAccessToken(authUserId);

  return calendarClient(accessToken);
};

const validateTimeZone = (timeZone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
  } catch {
    throw new Error(`Invalid IANA timezone: ${timeZone}`);
  }
};

const zonedDateTimeToUtc = (
  year: number,
  month: number,
  day: number,
  timeZone: string,
) => {
  const target = Date.UTC(year, month - 1, day);
  let timestamp = target;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = Object.fromEntries(
      formatter
        .formatToParts(new Date(timestamp))
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, Number(part.value)]),
    );
    const representedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    const adjustment = target - representedAsUtc;

    timestamp += adjustment;
    if (adjustment === 0) break;
  }

  return new Date(timestamp);
};

const getZonedDayBounds = (timeZone: string, now: Date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(now)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
  const nextDay = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + 1),
  );

  return {
    start: zonedDateTimeToUtc(parts.year, parts.month, parts.day, timeZone),
    end: zonedDateTimeToUtc(
      nextDay.getUTCFullYear(),
      nextDay.getUTCMonth() + 1,
      nextDay.getUTCDate(),
      timeZone,
    ),
  };
};

const validateIsoDateTime = (dateTime: string) => {
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(
      dateTime,
    ) ||
    !Number.isFinite(Date.parse(dateTime))
  ) {
    throw new Error("Calendar date-times must be valid ISO-8601 values with a timezone offset.");
  }
};

const formatEvent = (event: {
  id?: string | null;
  summary?: string | null;
  description?: string | null;
  location?: string | null;
  start?: { dateTime?: string | null; date?: string | null } | null;
  end?: { dateTime?: string | null; date?: string | null } | null;
  htmlLink?: string | null;
  hangoutLink?: string | null;
  attendees?: Array<{
    email?: string | null;
    displayName?: string | null;
  }> | null;
}) => {
  return {
    id: event.id,
    title: event.summary ?? "(no title)",
    description: event.description?.trim() || null,
    location: event.location?.trim() || null,
    start: event.start?.dateTime ?? event.start?.date ?? null,
    end: event.end?.dateTime ?? event.end?.date ?? null,
    htmlLink: event.htmlLink ?? null,
    meetLink: event.hangoutLink ?? null,
    attendees: (event.attendees ?? [])
      .map((person) => person.email || person.displayName)
      .filter((value): value is string => Boolean(value)),
  };
};

export const listUpcomingMeetings = async (input: {
  authUserId: string;
  maxResults: number;
  todayOnly: boolean;
  timeZone: string;
}) => {
  validateTimeZone(input.timeZone);
  const calendar = await calendarForUser(input.authUserId);

  let timeMin = new Date().toISOString();
  let timeMax: string | undefined;

  if (input.todayOnly) {
    const bounds = getZonedDayBounds(input.timeZone, new Date());
    timeMin = bounds.start.toISOString();
    timeMax = bounds.end.toISOString();
  }

  const response = await calendar.events.list({
    calendarId: "primary",
    timeMin,
    timeMax,
    timeZone: input.timeZone,
    maxResults: input.maxResults ?? 10,
    singleEvents: true,
    orderBy: "startTime",
  });

  return (response.data.items ?? []).map(formatEvent);
};

export const createMeeting = async (input: {
  authUserId: string;
  title: string;
  startIso: string;
  endIso: string;
  timeZone: string;
  description?: string;
  attendeeEmails?: string[];
  addGoogleMeet?: boolean;
}) => {
  validateTimeZone(input.timeZone);
  validateIsoDateTime(input.startIso);
  validateIsoDateTime(input.endIso);
  const calendar = await calendarForUser(input.authUserId);

  // enabling this one by default, as it is a common use case to have a meet link for meetings
  const withMeet = input.addGoogleMeet !== false;

  const response = await calendar.events.insert({
    calendarId: "primary",
    sendUpdates: "all",
    conferenceDataVersion: withMeet ? 1 : undefined,
    requestBody: {
      summary: input.title,
      description: input.description,
      start: {
        dateTime: input.startIso,
        timeZone: input.timeZone,
      },
      end: {
        dateTime: input.endIso,
        timeZone: input.timeZone,
      },
      attendees: (input.attendeeEmails || []).map((email) => ({ email })),
      conferenceData: withMeet
        ? {
            createRequest: {
              requestId: randomUUID(),
              conferenceSolutionKey: {
                type: "hangoutsMeet",
              },
            },
          }
        : undefined,
    },
  });

  return {
    ...formatEvent(response.data),
    inviteEmailSent: (input.attendeeEmails || []).length > 0,
    googleMeetAdded: withMeet,
  };
};

export const cancelMeeting = async (input: {
  authUserId: string;
  eventId: string;
}) => {
  const calendar = await calendarForUser(input.authUserId);

  await calendar.events.delete({
    calendarId: "primary",
    eventId: input.eventId,
    sendUpdates: "all",
  });

  return {
    canceled: true,
    eventId: input.eventId,
  };
};

export const rescheduleMeeting = async (input: {
  authUserId: string;
  eventId: string;
  startIso: string;
  endIso: string;
  timeZone: string;
}) => {
  validateTimeZone(input.timeZone);
  validateIsoDateTime(input.startIso);
  validateIsoDateTime(input.endIso);
  const calendar = await calendarForUser(input.authUserId);

  const response = await calendar.events.patch({
    calendarId: "primary",
    eventId: input.eventId,
    sendUpdates: "all",
    requestBody: {
      start: {
        dateTime: input.startIso,
        timeZone: input.timeZone,
      },
      end: {
        dateTime: input.endIso,
        timeZone: input.timeZone,
      },
    },
  });

  return formatEvent(response.data);
};

export const checkCalendarBusy = async (input: {
  authUserId: string;
  startIso: string;
  endIso: string;
  timeZone: string;
}) => {
  validateTimeZone(input.timeZone);
  validateIsoDateTime(input.startIso);
  validateIsoDateTime(input.endIso);
  const calendar = await calendarForUser(input.authUserId);

  const response = await calendar.freebusy.query({
    requestBody: {
      timeMin: input.startIso,
      timeMax: input.endIso,
      items: [
        {
          id: "primary",
        },
      ],
    },
  });

  const busy = response.data?.calendars?.primary?.busy ?? [];

  return {
    busy: busy.map((item) => ({
      start: item.start ?? null,
      end: item.end ?? null,
    })),
  };
};
