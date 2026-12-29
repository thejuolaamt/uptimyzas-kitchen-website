import { ACTIONS, Action, validLink } from "@/lib/actions";
import { getAdminClient } from "@/lib/supabase-admin";
import { paystack } from "@/lib/paystack";
import { notifyStatus } from "@/lib/notify";

function page(title: string, text: string, form = "") {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="font-family:Arial,sans-serif;color:#2C2C2C;margin:0;padding:32px 20px;text-align:center">
<img src="/logo.png" width="96" height="96" alt="Uptimyzas Kitchen"><h1 style="font-size:24px">${title}</h1><p>${text}</p>${form}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } }
  );
}

async function read(params: URLSearchParams) {
  const id = params.get("o") ?? "";
  const action = params.get("a") ?? "";
  if (!validLink(id, action, Number(params.get("e")), params.get("s") ?? "")) return null;
  const { data: order } = await getAdminClient()
    .from("online_orders")
    .select("id, order_number, status, payment_status, payment_reference, total")
    .eq("id", id)
    .maybeSingle();
  return order ? { order, rule: ACTIONS[action as Action], action } : null;
}

const badLink = () => page("This button does not work", "It may be too old. Please open your admin page.");

function notAllowed(number: number, status: string) {
  return page("Nothing to do", `Order #${number} is now "${status}", so this button is closed.`);
}

// Opening the link only shows a Confirm button. It changes nothing.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const found = await read(params);
  if (!found) return badLink();
  const { order, rule, action } = found;
  if (!(rule.from as readonly string[]).includes(order.status)) return notAllowed(order.order_number, order.status);

  const hidden = ["o", "a", "e", "s"].map((k) => `<input type="hidden" name="${k}" value="${params.get(k)}">`).join("");
  const money = action === "refund" ? ` \u20A6${Number(order.total).toLocaleString("en-NG")} will be sent back to the customer.` : "";
  return page(
    `${rule.label}?`,
    `Order #${order.order_number}.${money}`,
    `<form method="post">${hidden}<button style="background:#8B0000;color:#fff;border:0;border-radius:6px;padding:16px 40px;font-size:18px;font-weight:bold">Confirm</button></form>`
  );
}

export async function POST(req: Request) {
  const body = await req.formData();
  const params = new URLSearchParams();
  for (const [k, v] of body) params.set(k, String(v));

  const found = await read(params);
  if (!found) return badLink();
  const { order, rule, action } = found;
  if (!(rule.from as readonly string[]).includes(order.status)) return notAllowed(order.order_number, order.status);
  if (order.payment_status !== "paid") return page("Not paid", "This order has not been paid.");

  const db = getAdminClient();
  const setStatus = (status: string, current: string) =>
    db.from("online_orders")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .eq("status", current)
      .select("id");

  // Change the status first, so two taps can never refund twice
  const { data: changed, error } = await setStatus(rule.to, order.status);
  if (error) return page("Something went wrong", "Please try again.");
  if (!changed?.length) return page("Already changed", "Someone changed this order a moment ago.");

  if (action === "refund") {
    try {
      const result = await paystack("/refund", {
        method: "POST",
        body: JSON.stringify({ transaction: order.payment_reference }),
      });
      if (!result.status) {
        await setStatus(order.status, "cancelled");
        console.error("Refund refused", result.message);
        return page("Refund did not go through", "The order was not cancelled. Check your Paystack dashboard before trying again.");
      }
    } catch (e) {
      console.error("Refund unknown", e);
      return page("Please check Paystack", `Order #${order.order_number} is cancelled, but we could not confirm the refund. Check your Paystack dashboard.`);
    }
  }

  await notifyStatus(order.id, rule.to);
  return page("Done", `Order #${order.order_number} is updated.`);
}