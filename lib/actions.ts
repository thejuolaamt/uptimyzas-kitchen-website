import { createHmac, timingSafeEqual } from "crypto";

// What each email button does, and when it is allowed
export const ACTIONS = {
  accept: { label: "Accept order", from: ["received"], to: "cooking" },
  ready: { label: "Food is ready", from: ["cooking"], to: "ready" },
  collected: { label: "Collected", from: ["ready"], to: "completed" },
  refund: { label: "Cancel and refund", from: ["received", "cooking", "ready"], to: "cancelled" },
} as const;

export type Action = keyof typeof ACTIONS;

function sign(orderId: string, action: string, expires: number) {
  const secret = process.env.EMAIL_ACTION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Missing EMAIL_ACTION_SECRET");
  return createHmac("sha256", secret).update(`${orderId}|${action}|${expires}`).digest("hex");
}

export function actionLink(site: string, orderId: string, action: Action) {
  const expires = Date.now() + 2 * 24 * 60 * 60 * 1000; // works for 2 days
  return `${site}/api/order-action?o=${orderId}&a=${action}&e=${expires}&s=${sign(orderId, action, expires)}`;
}

export function validLink(orderId: string, action: string, expires: number, signature: string) {
  if (!Object.hasOwn(ACTIONS, action) || !(expires > Date.now())) return false;
  const a = Buffer.from(sign(orderId, action, expires));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}