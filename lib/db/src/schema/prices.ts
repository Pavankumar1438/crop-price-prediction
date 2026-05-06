import { pgTable, text, serial, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { cropsTable } from "./crops";

export const pricesTable = pgTable("crop_prices", {
  id: serial("id").primaryKey(),
  cropId: integer("crop_id").notNull().references(() => cropsTable.id),
  state: text("state").notNull(),
  district: text("district"),
  month: text("month").notNull(),
  year: integer("year").notNull(),
  minPrice: numeric("min_price", { precision: 10, scale: 2 }).notNull(),
  maxPrice: numeric("max_price", { precision: 10, scale: 2 }).notNull(),
  modalPrice: numeric("modal_price", { precision: 10, scale: 2 }).notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPriceSchema = createInsertSchema(pricesTable).omit({ id: true, recordedAt: true });
export type InsertPrice = z.infer<typeof insertPriceSchema>;
export type Price = typeof pricesTable.$inferSelect;
