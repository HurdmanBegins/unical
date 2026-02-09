import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})

export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider: text('provider', { enum: ['caldav', 'google', 'microsoft'] }).notNull(),
  label: text('label').notNull(),
  credentialsEncrypted: text('credentials_encrypted').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})

export const calendars = sqliteTable('calendars', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  accountId: integer('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  remoteId: text('remote_id').notNull(),
  name: text('name').notNull(),
  color: text('color').notNull().default('#3b82f6'),
  visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
  readOnly: integer('read_only', { mode: 'boolean' }).notNull().default(false),
  syncToken: text('sync_token'),
})

export const eventsCache = sqliteTable('events_cache', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  calendarId: integer('calendar_id').notNull().references(() => calendars.id, { onDelete: 'cascade' }),
  remoteId: text('remote_id').notNull(),
  title: text('title').notNull().default('(Sans titre)'),
  description: text('description'),
  location: text('location'),
  startAt: text('start_at').notNull(),
  endAt: text('end_at').notNull(),
  allDay: integer('all_day', { mode: 'boolean' }).notNull().default(false),
  recurrenceRule: text('recurrence_rule'),
  rawData: text('raw_data'),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})

export const pushSubscriptions = sqliteTable('push_subscriptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull(),
  keysJson: text('keys_json').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})

export const notificationSettings = sqliteTable('notification_settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  calendarId: integer('calendar_id').references(() => calendars.id, { onDelete: 'cascade' }),
  remindMinutes: integer('remind_minutes').notNull().default(15),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
})
