import { Router } from "express";
import {
    customerRedactWebhook,
    dataRequestWebhook,
    handleUninstallWebhook,
    orderWebhook,
    shopRedactWebhook
} from "../controllers/webhook.controller.js";
import { verifyWebhook } from "../middlewares/verifyWebhook.middleware.js";

const webhookRouter = new Router();

webhookRouter.post("/app_uninstalled", verifyWebhook, handleUninstallWebhook);
webhookRouter.post("/order-created", orderWebhook);
webhookRouter.post("/customers_data_request", verifyWebhook, dataRequestWebhook);
webhookRouter.post("/customers_redact", verifyWebhook, customerRedactWebhook);
webhookRouter.post("/shop_redact", verifyWebhook, shopRedactWebhook);

export default webhookRouter;
