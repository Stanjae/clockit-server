import { Router } from "express";
import organizationsRouter from "../modules/organizations/organization.route.js";
import uploadsRouter from "../modules/uploads/uploads.route.js";
import subscriptionPlansRouter from "../modules/subscription-plans/plans.route.js";
import paymentsRouter from "../modules/payments/payments.routes.js";

const apiRouter = Router();

apiRouter.use("/organizations", organizationsRouter);
apiRouter.use("/uploads", uploadsRouter);
apiRouter.use("/subscription-plans", subscriptionPlansRouter);
apiRouter.use("/payments", paymentsRouter);

apiRouter.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));

export { apiRouter };
