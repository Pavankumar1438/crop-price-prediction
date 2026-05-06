import { Router, type IRouter } from "express";
import healthRouter from "./health";
import cropsRouter from "./crops";
import predictionsRouter from "./predictions";
import marketRouter from "./market";

const router: IRouter = Router();

router.use(healthRouter);
router.use(cropsRouter);
router.use(predictionsRouter);
router.use(marketRouter);

export default router;
