import { sql } from "drizzle-orm"
import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  integer,
  text,
  timestamp,
  jsonb,
  index,
  unique,
  check,
} from "drizzle-orm/pg-core"

// ── Enums ──────────────────────────────────────────────────────────────────────

export const sessionStatusEnum = pgEnum("session_status", ["active", "paused", "stopped"])

export const promptResponseEnum = pgEnum("prompt_response", ["confirmed", "dismissed", "timeout"])

// ── Users ──────────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 255 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  displayName: varchar("display_name", { length: 255 }),
  avatarUrl: varchar("avatar_url", { length: 1024 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
})

// ── Devices ────────────────────────────────────────────────────────────────────

export const devices = pgTable(
  "devices",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    deviceType: varchar("device_type", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("devices_user_id_name_unique").on(table.userId, table.name)],
)

// ── Clients ─────────────────────────────────────────────────────────────────────

export const clients = pgTable(
  "clients",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("clients_user_id_name_unique").on(table.userId, table.name)],
)

// ── Projects ────────────────────────────────────────────────────────────────────

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
})

// ── Sessions ────────────────────────────────────────────────────────────────────

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    deviceId: integer("device_id").references(() => devices.id, { onDelete: "set null" }),
    parentDeviceId: integer("parent_device_id").references(() => devices.id, {
      onDelete: "set null",
    }),
    status: sessionStatusEnum("status").default("active").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    stoppedAt: timestamp("stopped_at", { withTimezone: true }),
    expectedDurationMin: integer("expected_duration_min"),
    durationOverrideMin: integer("duration_override_min"),
    goal: text("goal"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_status_idx").on(table.status),
    index("sessions_user_id_idx").on(table.userId),
    check(
      "sessions_stopped_after_started",
      sql`${table.stoppedAt} IS NULL OR ${table.stoppedAt} > ${table.startedAt}`,
    ),
    check(
      "sessions_expected_duration_positive",
      sql`${table.expectedDurationMin} IS NULL OR ${table.expectedDurationMin} > 0`,
    ),
    check(
      "sessions_duration_override_positive",
      sql`${table.durationOverrideMin} IS NULL OR ${table.durationOverrideMin} > 0`,
    ),
  ],
)

// ── Session Tags ────────────────────────────────────────────────────────────────

export const sessionTags = pgTable("session_tags", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  tag: varchar("tag", { length: 255 }).notNull(),
})

// ── Pauses ──────────────────────────────────────────────────────────────────────

export const pauses = pgTable(
  "pauses",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    deviceId: integer("device_id").references(() => devices.id, { onDelete: "set null" }),
    pausedAt: timestamp("paused_at", { withTimezone: true }).defaultNow().notNull(),
    resumedAt: timestamp("resumed_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "pauses_resumed_after_paused",
      sql`${table.resumedAt} IS NULL OR ${table.resumedAt} > ${table.pausedAt}`,
    ),
  ],
)

// ── Prompts ─────────────────────────────────────────────────────────────────────

export const prompts = pgTable(
  "prompts",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    deviceId: integer("device_id").references(() => devices.id, { onDelete: "set null" }),
    shownAt: timestamp("shown_at", { withTimezone: true }).defaultNow().notNull(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    response: promptResponseEnum("response"),
  },
  (table) => [
    check(
      "prompts_responded_after_shown",
      sql`${table.respondedAt} IS NULL OR ${table.respondedAt} > ${table.shownAt}`,
    ),
    check(
      "prompts_response_consistency",
      sql`(${table.response} IS NULL) = (${table.respondedAt} IS NULL)`,
    ),
  ],
)

// ── Notification Events ─────────────────────────────────────────────────────────

export const notificationEvents = pgTable(
  "notification_events",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 100 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message"),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }).defaultNow().notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (table) => [
    unique("notification_events_dedup").on(table.sessionId, table.eventType, table.deliveredAt),
  ],
)

// ── Event Log ───────────────────────────────────────────────────────────────────

export const eventLog = pgTable(
  "event_log",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    deviceId: integer("device_id").references(() => devices.id, { onDelete: "set null" }),
    eventType: varchar("event_type", { length: 100 }).notNull(),
    payload: jsonb("payload"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("event_log_session_event_idx").on(table.sessionId, table.eventType)],
)

// ── Settings ────────────────────────────────────────────────────────────────────

export const settings = pgTable(
  "settings",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: varchar("key", { length: 255 }).notNull(),
    value: jsonb("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("settings_user_id_key_unique").on(table.userId, table.key)],
)
