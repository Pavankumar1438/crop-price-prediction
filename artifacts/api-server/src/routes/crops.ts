import { Router, type IRouter } from "express";
import { eq, desc, avg, sql } from "drizzle-orm";
import { db, cropsTable, pricesTable } from "@workspace/db";
import {
  GetCropParams,
  GetCropPricesParams,
  GetCropPricesQueryParams,
  getCropPricesQueryMonthsDefault,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/crops", async (req, res): Promise<void> => {
  const crops = await db.select().from(cropsTable).orderBy(cropsTable.name);

  // Compute avg price and price change for each crop
  const result = await Promise.all(
    crops.map(async (crop) => {
      const recent = await db
        .select({ modal: pricesTable.modalPrice })
        .from(pricesTable)
        .where(eq(pricesTable.cropId, crop.id))
        .orderBy(desc(pricesTable.recordedAt))
        .limit(2);

      const currentPrice = recent[0] ? parseFloat(String(recent[0].modal)) : null;
      const prevPrice = recent[1] ? parseFloat(String(recent[1].modal)) : null;
      const priceChange = currentPrice && prevPrice
        ? parseFloat((((currentPrice - prevPrice) / prevPrice) * 100).toFixed(2))
        : null;

      return {
        ...crop,
        avgPrice: currentPrice,
        priceChange,
      };
    })
  );

  res.json(result);
});

router.get("/crops/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetCropParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_params", message: parsed.error.message });
    return;
  }

  const [crop] = await db.select().from(cropsTable).where(eq(cropsTable.id, parsed.data.id));
  if (!crop) {
    res.status(404).json({ error: "not_found", message: "Crop not found" });
    return;
  }

  const recent = await db
    .select({ modal: pricesTable.modalPrice })
    .from(pricesTable)
    .where(eq(pricesTable.cropId, crop.id))
    .orderBy(desc(pricesTable.recordedAt))
    .limit(2);

  const currentPrice = recent[0] ? parseFloat(String(recent[0].modal)) : null;
  const prevPrice = recent[1] ? parseFloat(String(recent[1].modal)) : null;
  const priceChange = currentPrice && prevPrice
    ? parseFloat((((currentPrice - prevPrice) / prevPrice) * 100).toFixed(2))
    : null;

  res.json({ ...crop, avgPrice: currentPrice, priceChange });
});

router.get("/crops/:id/prices", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const pathParsed = GetCropPricesParams.safeParse({ id: parseInt(rawId, 10) });
  if (!pathParsed.success) {
    res.status(400).json({ error: "invalid_params", message: pathParsed.error.message });
    return;
  }

  const queryParsed = GetCropPricesQueryParams.safeParse({
    state: req.query.state,
    months: req.query.months ? parseInt(String(req.query.months), 10) : getCropPricesQueryMonthsDefault,
  });
  if (!queryParsed.success) {
    res.status(400).json({ error: "invalid_query", message: queryParsed.error.message });
    return;
  }

  const { state, months } = queryParsed.data;
  const limit = months ?? getCropPricesQueryMonthsDefault;

  let query = db
    .select()
    .from(pricesTable)
    .where(eq(pricesTable.cropId, pathParsed.data.id))
    .orderBy(desc(pricesTable.recordedAt))
    .limit(limit);

  if (state) {
    query = db
      .select()
      .from(pricesTable)
      .where(sql`${pricesTable.cropId} = ${pathParsed.data.id} AND ${pricesTable.state} = ${state}`)
      .orderBy(desc(pricesTable.recordedAt))
      .limit(limit) as typeof query;
  }

  const prices = await query;
  res.json(prices.reverse().map(p => ({
    ...p,
    minPrice: parseFloat(String(p.minPrice)),
    maxPrice: parseFloat(String(p.maxPrice)),
    modalPrice: parseFloat(String(p.modalPrice)),
    recordedAt: p.recordedAt.toISOString(),
  })));
});

export default router;
