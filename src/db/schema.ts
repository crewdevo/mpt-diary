import {
  boolean,
  customType,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// author — хеш идентификатора устройства, наружу никогда не отдаётся.
// name = null означает анонимную публикацию.
export const posts = pgTable(
  "wall_posts",
  {
    id: serial("id").primaryKey(),
    author: text("author").notNull(),
    name: text("name"),
    group: text("group_name"),
    body: text("body").notNull(),
    hidden: boolean("hidden").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("wall_posts_author_idx").on(t.author, t.createdAt)],
);

const postId = () =>
  integer("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" });

export const photos = pgTable(
  "wall_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: postId(),
    position: integer("position").notNull(),
    data: bytea("data").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
  },
  (t) => [index("wall_photos_post_idx").on(t.postId)],
);

export const comments = pgTable(
  "wall_comments",
  {
    id: serial("id").primaryKey(),
    postId: postId(),
    author: text("author").notNull(),
    name: text("name"),
    group: text("group_name"),
    body: text("body").notNull(),
    hidden: boolean("hidden").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("wall_comments_post_idx").on(t.postId)],
);

export const reactions = pgTable(
  "wall_reactions",
  {
    postId: postId(),
    author: text("author").notNull(),
    emoji: text("emoji").notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.author] })],
);

export const reports = pgTable(
  "wall_reports",
  {
    target: text("target").notNull(), // "post" | "comment"
    targetId: integer("target_id").notNull(),
    author: text("author").notNull(),
  },
  (t) => [primaryKey({ columns: [t.target, t.targetId, t.author] })],
);
