import { pgTable, text, serial, timestamp, numeric, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { cropsTable } from "./crops";

export const predictionsTable = pgTable("predictions", {
  id: serial("id").primaryKey(),
  cropId: integer("crop_id").notNull().references(() => cropsTable.id),
  state: text("state").notNull(),
  district: text("district"),
  predictedPrice: numeric("predicted_price", { precision: 10, scale: 2 }).notNull(),
  trend: text("trend").notNull(),
  trendPercentage: numeric("trend_percentage", { precision: 5, scale: 2 }).notNull(),
  confidenceScore: numeric("confidence_score", { precision: 5, scale: 2 }).notNull(),
  algorithm: text("algorithm").notNull().default("ARIMA"),
  accuracy: numeric("accuracy", { precision: 5, scale: 2 }).notNull(),
  predictedPrices: jsonb("predicted_prices").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({ id: true, createdAt: true });
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Prediction = typeof predictionsTable.$inferSelect;
