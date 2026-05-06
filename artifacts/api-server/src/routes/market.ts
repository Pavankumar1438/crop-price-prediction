import { Router, type IRouter } from "express";
import { desc, eq, avg, count, sql } from "drizzle-orm";
import { db, cropsTable, pricesTable, predictionsTable } from "@workspace/db";
import { GetMonthlyTrendsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/market/states", async (_req, res): Promise<void> => {
  const result = await db
    .selectDistinct({ state: pricesTable.state })
    .from(pricesTable)
    .orderBy(pricesTable.state);

  res.json(result.map(r => r.state));
});

router.get("/market/trending", async (_req, res): Promise<void> => {
  const crops = await db.select().from(cropsTable);

  const trending = await Promise.all(
    crops.map(async crop => {
      const recent = await db
        .select({ modal: pricesTable.modalPrice, month: pricesTable.month, year: pricesTable.year })
        .from(pricesTable)
        .where(eq(pricesTable.cropId, crop.id))
        .orderBy(desc(pricesTable.recordedAt))
        .limit(2);

      if (recent.length < 2) return null;

      const current = parseFloat(String(recent[0].modal));
      const prev = parseFloat(String(recent[1].modal));
      const changePercent = prev > 0 ? parseFloat((((current - prev) / prev) * 100).toFixed(2)) : 0;
      const trend = changePercent > 1 ? "rising" : changePercent < -1 ? "falling" : "stable";

      return {
        cropId: crop.id,
        cropName: crop.name,
        category: crop.category,
        currentPrice: current,
        previousPrice: prev,
        changePercent,
        trend,
      };
    })
  );

  const result = trending.filter(Boolean).sort((a, b) => Math.abs(b!.changePercent) - Math.abs(a!.changePercent));
  res.json(result);
});

router.get("/market/summary", async (_req, res): Promise<void> => {
  const [totalCropsRow] = await db.select({ count: count() }).from(cropsTable);
  const [totalRecordsRow] = await db.select({ count: count() }).from(pricesTable);
  const [recentPredictionsRow] = await db.select({ count: count() }).from(predictionsTable);

  const mostTrackedResult = await db
    .select({ cropId: predictionsTable.cropId, cnt: count() })
    .from(predictionsTable)
    .groupBy(predictionsTable.cropId)
    .orderBy(desc(count()))
    .limit(1);

  let mostTrackedCrop: string | null = null;
  if (mostTrackedResult[0]) {
    const [crop] = await db.select().from(cropsTable).where(eq(cropsTable.id, mostTrackedResult[0].cropId));
    mostTrackedCrop = crop?.name ?? null;
  }

  const crops = await db.select().from(cropsTable);

  const changes = await Promise.all(
    crops.map(async crop => {
      const recent = await db
        .select({ modal: pricesTable.modalPrice })
        .from(pricesTable)
        .where(eq(pricesTable.cropId, crop.id))
        .orderBy(desc(pricesTable.recordedAt))
        .limit(2);

      if (recent.length < 2) return null;
      const current = parseFloat(String(recent[0].modal));
      const prev = parseFloat(String(recent[1].modal));
      const changePercent = prev > 0 ? ((current - prev) / prev) * 100 : 0;
      return { cropId: crop.id, cropName: crop.name, category: crop.category, currentPrice: current, previousPrice: prev, changePercent };
    })
  );

  const validChanges = changes.filter(Boolean) as NonNullable<typeof changes[0]>[];
  const avgPriceChange = validChanges.length > 0
    ? parseFloat((validChanges.reduce((a, b) => a + b!.changePercent, 0) / validChanges.length).toFixed(2))
    : 0;

  const sorted = [...validChanges].sort((a, b) => b!.changePercent - a!.changePercent);
  const topGainers = sorted.slice(0, 3).map(c => ({
    ...c!,
    changePercent: parseFloat(c!.changePercent.toFixed(2)),
    trend: c!.changePercent > 1 ? "rising" as const : c!.changePercent < -1 ? "falling" as const : "stable" as const,
  }));
  const topLosers = sorted.slice(-3).reverse().map(c => ({
    ...c!,
    changePercent: parseFloat(c!.changePercent.toFixed(2)),
    trend: c!.changePercent > 1 ? "rising" as const : c!.changePercent < -1 ? "falling" as const : "stable" as const,
  }));

  res.json({
    totalCrops: totalCropsRow?.count ?? 0,
    totalRecords: totalRecordsRow?.count ?? 0,
    avgPriceChange,
    topGainers,
    topLosers,
    recentPredictions: recentPredictionsRow?.count ?? 0,
    mostTrackedCrop,
  });
});

router.get("/market/monthly-trends", async (req, res): Promise<void> => {
  const parsed = GetMonthlyTrendsQueryParams.safeParse({
    year: req.query.year ? parseInt(String(req.query.year), 10) : undefined,
  });

  const year = parsed.success && parsed.data.year ? parsed.data.year : new Date().getFullYear();

  const results = await db
    .select({
      month: pricesTable.month,
      year: pricesTable.year,
      cropId: pricesTable.cropId,
      cropName: cropsTable.name,
      avgPrice: avg(pricesTable.modalPrice),
    })
    .from(pricesTable)
    .leftJoin(cropsTable, eq(pricesTable.cropId, cropsTable.id))
    .where(eq(pricesTable.year, year))
    .groupBy(pricesTable.month, pricesTable.year, pricesTable.cropId, cropsTable.name)
    .orderBy(pricesTable.year, pricesTable.cropId);

  res.json(results.map(r => ({
    month: r.month,
    year: r.year,
    cropId: r.cropId,
    cropName: r.cropName ?? "Unknown",
    avgPrice: parseFloat(String(r.avgPrice ?? 0)),
  })));
});

export default router;
