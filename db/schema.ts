import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";
export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  priceM: integer("price_m").notNull(),
  priceL: integer("price_l").notNull(),
  availableSizesJson: text("available_sizes_json").notNull().default('["M","L"]'),
  active: integer("active").notNull().default(1),
  isDemo: integer("is_demo").notNull().default(1),
  imageCrop: text("image_crop").notNull().default("coffee"),
  imageUrl: text("image_url").notNull().default(""),
  extrasJson: text("extras_json").notNull().default("[]"),
  sortOrder: integer("sort_order").notNull().default(0),
  version: integer("version").notNull().default(1),
  updatedAt: text("updated_at").notNull(),
});
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
export const siteContent = sqliteTable("site_content", {
  id: text("id").primaryKey(),
  draftJson: text("draft_json").notNull(),
  publishedJson: text("published_json").notNull(),
  version: integer("version").notNull().default(1),
  publishedVersion: integer("published_version").notNull().default(0),
  updatedBy: text("updated_by").notNull(),
  updatedAt: text("updated_at").notNull(),
  publishedAt: text("published_at"),
});
export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  objectKey: text("object_key").notNull(),
  filename: text("filename").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  ownerId: text("owner_id").notNull(),
  createdAt: text("created_at").notNull(),
});
export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    ownerId: text("owner_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    requestHash: text("request_hash").notNull(),
    status: text("status").notNull().default("pending"),
    lastEventId: text("last_event_id").notNull().default(""),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    fulfillment: text("fulfillment").notNull(),
    note: text("note").notNull(),
    requestedTime: text("requested_time").notNull().default(""),
    paymentMethod: text("payment_method").notNull().default("cod"),
    channel: text("channel").notNull().default("web"),
    itemsJson: text("items_json").notNull(),
    subtotal: integer("subtotal").notNull(),
    shippingFee: integer("shipping_fee").notNull(),
    total: integer("total").notNull(),
    isDemo: integer("is_demo").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("orders_owner_idempotency").on(t.ownerId, t.idempotencyKey),
    uniqueIndex("orders_code").on(t.code),
    index("orders_created").on(t.createdAt),
    index("orders_owner_created").on(t.ownerId, t.createdAt),
  ],
);
export const events = sqliteTable(
  "order_events",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    actorId: text("actor_id").notNull(),
    fromStatus: text("from_status").notNull(),
    toStatus: text("to_status").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("events_order").on(t.orderId, t.createdAt)],
);
export const limits = sqliteTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    expiresAt: integer("expires_at").notNull(),
  },
  (t) => [index("rate_expiry").on(t.expiresAt)],
);
