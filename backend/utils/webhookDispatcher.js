import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import {prisma} from "./prisma.ts";

export const WEBHOOK_EVENTS = [
    "order.created",
    "order.refund_requested",
    "order.refund_approved",
    "order.refund_denied",
];

const REQUEST_TIMEOUT_MS = 5000;
const RETRY_DELAYS_MS = [10_000, 60_000, 5 * 60_000, 30 * 60_000];
const MAX_ATTEMPTS = RETRY_DELAYS_MS.length + 1;

function isPrivateIPv4(ip) {
    const [a, b] = ip.split(".").map(Number);
    return (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
        (a === 169 && b === 254) || // link-local / cloud metadata
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224 // multicast / reserved
    );
}

function isPrivateIPv6(ip) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return true;
    if (v.startsWith("::ffff:")) {
        const mapped = v.slice(7);
        return net.isIPv4(mapped) ? isPrivateIPv4(mapped) : true;
    }
    return (
        v.startsWith("fc") ||
        v.startsWith("fd") ||
        v.startsWith("fe8") ||
        v.startsWith("fe9") ||
        v.startsWith("fea") ||
        v.startsWith("feb")
    );
}

function isPrivateAddress(ip) {
    return net.isIPv4(ip) ? isPrivateIPv4(ip) : isPrivateIPv6(ip);
}

export async function assertSafeWebhookUrl(rawUrl) {
    let url;
    try {
        url = new URL(rawUrl);
    } catch {
        throw new Error("Webhook URL is not a valid URL");
    }

    const isProd = process.env.NODE_ENV === "production";
    const allowPrivate = !isProd && process.env.WEBHOOK_ALLOW_PRIVATE === "true";

    if (url.protocol !== "https:" && !(allowPrivate && url.protocol === "http:")) {
        throw new Error("Webhook URL must use https");
    }
    if (url.username || url.password) {
        throw new Error("Webhook URL must not contain credentials");
    }
    if (allowPrivate) return url;

    const host = url.hostname.replace(/^\[|\]$/g, "");
    let addresses;
    try {
        addresses = await dns.lookup(host, {all: true});
    } catch {
        throw new Error("Could not resolve the webhook host");
    }
    if (addresses.length === 0 || addresses.some(({address}) => isPrivateAddress(address))) {
        throw new Error("Webhook URL must point to a public address");
    }
    return url;
}


export function generateWebhookSecret() {
    return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}

async function attemptDelivery(deliveryId, attempt) {
    const delivery = await prisma.webhookDelivery.findUnique({
        where: {id: deliveryId},
        include: {webhook: true},
    });
    if (!delivery || !delivery.webhook.active) return;

    const {webhook} = delivery;

    const body = JSON.stringify({
        id: delivery.id,
        event: delivery.event,
        createdAt: delivery.createdAt.toISOString(),
        data: delivery.payload,
    });
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = crypto
        .createHmac("sha256", webhook.secret)
        .update(`${timestamp}.${body}`)
        .digest("hex");

    let status = null;
    try {
        await assertSafeWebhookUrl(webhook.url);
        const response = await fetch(webhook.url, {
            method: "POST",
            redirect: "manual",
            headers: {
                "Content-Type": "application/json",
                "User-Agent": "Marketplace-Webhooks/1.0",
                "X-Webhook-Id": delivery.id,
                "X-Webhook-Event": delivery.event,
                "X-Webhook-Timestamp": timestamp,
                "X-Webhook-Signature": `sha256=${signature}`,
            },
            body,
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        status = response.status;
        await response.body?.cancel();
    } catch (error) {
        console.error(`Webhook ${webhook.id} delivery ${deliveryId} failed:`, error.message);
    }

    const success = status !== null && status >= 200 && status < 300;
    await prisma.webhookDelivery.update({
        where: {id: deliveryId},
        data: {status, attempts: attempt, success},
    });

    if (!success && attempt < MAX_ATTEMPTS) {
        const timer = setTimeout(() => {
            attemptDelivery(deliveryId, attempt + 1).catch(console.error);
        }, RETRY_DELAYS_MS[attempt - 1]);
        timer.unref?.();
    }
}

export async function dispatchWebhook(sellerId, event, payload) {
    try {
        const hooks = await prisma.webhook.findMany({
            where: {sellerId, active: true, events: {has: event}},
        });
        for (const hook of hooks) {
            const delivery = await prisma.webhookDelivery.create({
                data: {webhookId: hook.id, event, payload},
            });
            attemptDelivery(delivery.id, 1).catch(console.error); // fire and forget
        }
    } catch (error) {
        console.error("dispatchWebhook error:", error);
    }
}

export async function dispatchOrderEvent(orderId, event, extra = {}) {
    try {
        const order = await prisma.order.findUnique({
            where: {id: orderId},
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                name: true,
                                company: {select: {users: {select: {userId: true}}}},
                            },
                        },
                    },
                },
            },
        });
        if (!order) return;

        const itemsBySeller = new Map();
        for (const item of order.items) {
            for (const {userId} of item.product.company.users) {
                if (!itemsBySeller.has(userId)) itemsBySeller.set(userId, []);
                itemsBySeller.get(userId).push(item);
            }
        }

        for (const [sellerId, items] of itemsBySeller) {
            await dispatchWebhook(sellerId, event, {
                orderId: order.id,
                status: order.status,
                orderDate: order.orderDate,
                shippingAddress: order.shippingAddress,
                items: items.map((item) => ({
                    productId: item.productId,
                    name: item.product.name,
                    quantity: item.quantity,
                    priceAtPurchase: Number(item.priceAtPurchase),
                })),
                ...extra,
            });
        }
    } catch (error) {
        console.error("dispatchOrderEvent error:", error);
    }
}

export async function retryDelivery(deliveryId, sellerId) {
    const delivery = await prisma.webhookDelivery.findFirst({
        where: {id: deliveryId, webhook: {sellerId}},
    });
    if (!delivery) return false;

    await prisma.webhookDelivery.update({
        where: {id: deliveryId},
        data: {attempts: 0, success: false, status: null},
    });
    attemptDelivery(deliveryId, 1).catch(console.error);
    return true;
}