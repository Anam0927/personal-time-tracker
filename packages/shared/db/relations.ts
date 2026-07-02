import { relations } from "drizzle-orm"
import {
  users,
  devices,
  clients,
  projects,
  sessions,
  sessionTags,
  pauses,
  prompts,
  notificationEvents,
  eventLog,
  settings,
} from "./schema"

// ── Relations ────────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  devices: many(devices),
  clients: many(clients),
  sessions: many(sessions),
  settings: many(settings),
}))

export const devicesRelations = relations(devices, ({ one, many }) => ({
  user: one(users, { fields: [devices.userId], references: [users.id] }),
  sessions: many(sessions, { relationName: "sessions_device" }),
  parentSessions: many(sessions, { relationName: "sessions_parent_device" }),
  pauses: many(pauses),
  prompts: many(prompts),
  eventLogEntries: many(eventLog),
}))

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user: one(users, { fields: [clients.userId], references: [users.id] }),
  projects: many(projects),
  sessions: many(sessions),
}))

export const projectsRelations = relations(projects, ({ one, many }) => ({
  client: one(clients, { fields: [projects.clientId], references: [clients.id] }),
  sessions: many(sessions),
}))

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
  client: one(clients, { fields: [sessions.clientId], references: [clients.id] }),
  project: one(projects, { fields: [sessions.projectId], references: [projects.id] }),
  device: one(devices, {
    fields: [sessions.deviceId],
    references: [devices.id],
    relationName: "sessions_device",
  }),
  parentDevice: one(devices, {
    fields: [sessions.parentDeviceId],
    references: [devices.id],
    relationName: "sessions_parent_device",
  }),
  tags: many(sessionTags),
  pauses: many(pauses),
  prompts: many(prompts),
  notifications: many(notificationEvents),
  events: many(eventLog),
}))

export const sessionTagsRelations = relations(sessionTags, ({ one }) => ({
  session: one(sessions, { fields: [sessionTags.sessionId], references: [sessions.id] }),
}))

export const pausesRelations = relations(pauses, ({ one }) => ({
  session: one(sessions, { fields: [pauses.sessionId], references: [sessions.id] }),
  device: one(devices, { fields: [pauses.deviceId], references: [devices.id] }),
}))

export const promptsRelations = relations(prompts, ({ one }) => ({
  session: one(sessions, { fields: [prompts.sessionId], references: [sessions.id] }),
  device: one(devices, { fields: [prompts.deviceId], references: [devices.id] }),
}))

export const notificationEventsRelations = relations(notificationEvents, ({ one }) => ({
  session: one(sessions, { fields: [notificationEvents.sessionId], references: [sessions.id] }),
}))

export const eventLogRelations = relations(eventLog, ({ one }) => ({
  session: one(sessions, { fields: [eventLog.sessionId], references: [sessions.id] }),
  device: one(devices, { fields: [eventLog.deviceId], references: [devices.id] }),
}))

export const settingsRelations = relations(settings, ({ one }) => ({
  user: one(users, { fields: [settings.userId], references: [users.id] }),
}))
