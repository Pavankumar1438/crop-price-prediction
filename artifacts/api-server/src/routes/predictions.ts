import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, cropsTable, pricesTable, predictionsTable } from "@workspace/db";
import { CreatePredictionBody, ListPredictionsQueryParams, listPredictionsQueryLimitDefault } from "@workspace/api-zod";
import { predictPrices, type PricePoint } from "../lib/prediction";

const router: IRouter = Router();

router.post("/predictions", async (req, res): Promise<void> => {
  const parsed = CreatePredictionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_body", message: parsed.error.message });
    return;
  }

  const { cropId, state, district, forecastMonths = 3 } = parsed.data;

  const [crop] = await db.select().from(cropsTable).where(eq(cropsTable.id, cropId));
  if (!crop) {
    res.status(404).json({ error: "not_found", message: "Crop not found" });
    return;
  }

  // Fetch historical prices
  const historical = await db
    .select()
    .from(pricesTable)
    .where(eq(pricesTable.cropId, cropId))
    .orderBy(desc(pricesTable.recordedAt))
    .limit(24);

  const filteredByState = state
    ? historical.filter(p => p.state.toLowerCase() === state.toLowerCase())
    : historical;

  const priceHistory = (filteredByState.length >= 3 ? filteredByState : historical)
    .reverse()
    .map<PricePoint>(p => ({
      value: parseFloat(String(p.modalPrice)),
      month: p.month,
      year: p.year,
    }));

  const currentPrice = priceHistory.length > 0 ? priceHistory[priceHistory.length - 1].value : 0;

  const prediction = predictPrices(priceHistory, forecastMonths ?? 3);

  // Save prediction to DB
  const [savedPrediction] = await db
    .insert(predictionsTable)
    .values({
      cropId,
      state,
      district: district ?? null,
      predictedPrice: String(prediction.predictedPrices[0]?.predictedPrice ?? currentPrice),
      trend: prediction.trend,
      trendPercentage: String(prediction.trendPercentage),
      confidenceScore: String(prediction.confidenceScore),
      algorithm: prediction.algorithm,
      accuracy: String(prediction.accuracy),
      predictedPrices: prediction.predictedPrices,
    })
    .returning();

  const historicalFormatted = filteredByState.length >= 3 ? filteredByState : historical;

  res.json({
    crop: {
      ...crop,
      avgPrice: currentPrice,
      priceChange: null,
    },
    state,
    currentPrice,
    predictedPrices: prediction.predictedPrices,
    historicalPrices: historicalFormatted.reverse().map(p => ({
      ...p,
      minPrice: parseFloat(String(p.minPrice)),
      maxPrice: parseFloat(String(p.maxPrice)),
      modalPrice: parseFloat(String(p.modalPrice)),
      recordedAt: p.recordedAt.toISOString(),
    })),
    trend: prediction.trend,
    trendPercentage: prediction.trendPercentage,
    confidenceScore: prediction.confidenceScore,
    algorithm: prediction.algorithm,
    accuracy: prediction.accuracy,
    savedPredictionId: savedPrediction.id,
  });
});

router.get("/predictions", async (req, res): Promise<void> => {
  const parsed = ListPredictionsQueryParams.safeParse({
    limit: req.query.limit ? parseInt(String(req.query.limit), 10) : listPredictionsQueryLimitDefault,
  });

  const limit = parsed.success ? (parsed.data.limit ?? listPredictionsQueryLimitDefault) : listPredictionsQueryLimitDefault;

  const preds = await db
    .select({
      id: predictionsTable.id,
      cropId: predictionsTable.cropId,
      cropName: cropsTable.name,
      state: predictionsTable.state,
      predictedPrice: predictionsTable.predictedPrice,
      trend: predictionsTable.trend,
      confidenceScore: predictionsTable.confidenceScore,
      createdAt: predictionsTable.createdAt,
    })
    .from(predictionsTable)
    .leftJoin(cropsTable, eq(predictionsTable.cropId, cropsTable.id))
    .orderBy(desc(predictionsTable.createdAt))
    .limit(limit);

  res.json(preds.map(p => ({
    ...p,
    cropName: p.cropName ?? "Unknown",
    predictedPrice: parseFloat(String(p.predictedPrice)),
    confidenceScore: parseFloat(String(p.confidenceScore)),
    createdAt: p.createdAt.toISOString(),
  })));
});

export default router;
