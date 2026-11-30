import {prisma} from "../utils/prisma.ts";
import {
    WEBHOOK_EVENTS,
    assertSafeWebhookUrl,
    generateWebhookSecret,
    retryDelivery,
} from "../utils/webhookDispatcher.js";

const MAX_WEBHOOKS_PER_SELLER = 10;

const publicFields = {
    id: true,
    url: true,
    events: true,
    active: true,
    createdAt: true,
};

function requireSeller(req, res) {
    if (req.user?.role !== "seller") {
        res.status(403).json({error: "Only sellers can manage webhooks"});
        return null;
    }
    const sellerId = Number(req.user.userId);
    if (!Number.isInteger(sellerId)) {
        res.status(401).json({error: "Invalid user"});
        return null;
    }
    return sellerId;
}

function parseEvents(events) {
    if (!Array.isArray(events) || events.length === 0) return null;
    if (!events.every((event) => WEBHOOK_EVENTS.includes(event))) return null;
    return [...new Set(events)];
}

function isJsonObject(body) {
    return body && typeof body === "object" && !Array.isArray(body);
}

export function listEvents(req, res) {
    return res.status(200).json({events: WEBHOOK_EVENTS});
}

export async function listWebhooks(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        const webhooks = await prisma.webhook.findMany({
            where: {sellerId},
            orderBy: {createdAt: "desc"},
            select: publicFields,
        });
        return res.status(200).json({webhooks});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}

export async function createWebhook(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        if (!isJsonObject(req.body)) {
            return res.status(400).json({error: "Request body must be a JSON object"});
        }
        const url = typeof req.body.url === "string" ? req.body.url.trim() : "";
        const events = parseEvents(req.body.events);
        if (!url) {
            return res.status(400).json({error: "url is required"});
        }
        if (!events) {
            return res.status(400).json({
                error: `events must be a non-empty array of: ${WEBHOOK_EVENTS.join(", ")}`,
            });
        }

        try {
            await assertSafeWebhookUrl(url);
        } catch (error) {
            return res.status(400).json({error: error.message});
        }

        const count = await prisma.webhook.count({where: {sellerId}});
        if (count >= MAX_WEBHOOKS_PER_SELLER) {
            return res.status(409).json({
                error: `You can have at most ${MAX_WEBHOOKS_PER_SELLER} webhooks`,
            });
        }

        const secret = generateWebhookSecret();
        const webhook = await prisma.webhook.create({
            data: {sellerId, url, events, secret},
            select: publicFields,
        });

        // The only time the secret is shown (besides rotating it).
        return res.status(201).json({webhook: {...webhook, secret}});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}

export async function updateWebhook(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        const {id} = req.params;
        if (!isJsonObject(req.body)) {
            return res.status(400).json({error: "Request body must be a JSON object"});
        }

        const existing = await prisma.webhook.findFirst({where: {id, sellerId}});
        if (!existing) {
            return res.status(404).json({error: "Webhook not found"});
        }

        const data = {};

        if (req.body.url !== undefined) {
            const url = typeof req.body.url === "string" ? req.body.url.trim() : "";
            if (!url) {
                return res.status(400).json({error: "url must be a non-empty string"});
            }
            try {
                await assertSafeWebhookUrl(url);
            } catch (error) {
                return res.status(400).json({error: error.message});
            }
            data.url = url;
        }

        if (req.body.events !== undefined) {
            const events = parseEvents(req.body.events);
            if (!events) {
                return res.status(400).json({
                    error: `events must be a non-empty array of: ${WEBHOOK_EVENTS.join(", ")}`,
                });
            }
            data.events = events;
        }

        if (req.body.active !== undefined) {
            if (typeof req.body.active !== "boolean") {
                return res.status(400).json({error: "active must be true or false"});
            }
            data.active = req.body.active;
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({error: "Nothing to update"});
        }

        const webhook = await prisma.webhook.update({
            where: {id},
            data,
            select: publicFields,
        });
        return res.status(200).json({webhook});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}

export async function deleteWebhook(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        const result = await prisma.webhook.deleteMany({
            where: {id: req.params.id, sellerId},
        });
        if (result.count === 0) {
            return res.status(404).json({error: "Webhook not found"});
        }
        return res.status(200).json({message: "Webhook deleted"});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}

export async function rotateSecret(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        const existing = await prisma.webhook.findFirst({
            where: {id: req.params.id, sellerId},
        });
        if (!existing) {
            return res.status(404).json({error: "Webhook not found"});
        }

        const secret = generateWebhookSecret();
        await prisma.webhook.update({where: {id: existing.id}, data: {secret}});
        return res.status(200).json({secret});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}

export async function listDeliveries(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        const webhook = await prisma.webhook.findFirst({
            where: {id: req.params.id, sellerId},
            select: {id: true},
        });
        if (!webhook) {
            return res.status(404).json({error: "Webhook not found"});
        }

        const deliveries = await prisma.webhookDelivery.findMany({
            where: {webhookId: webhook.id},
            orderBy: {createdAt: "desc"},
            take: 50,
        });
        return res.status(200).json({deliveries});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}

export async function resendDelivery(req, res) {
    try {
        const sellerId = requireSeller(req, res);
        if (sellerId === null) return;

        const found = await retryDelivery(req.params.deliveryId, sellerId);
        if (!found) {
            return res.status(404).json({error: "Delivery not found"});
        }
        return res.status(202).json({message: "Delivery queued"});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: "There was an internal server error"});
    }
}