import { getAdminClient } from "./supabase-admin";

const SITE = "https://www.uptimyzaskitchen.com";
const OWNER = "uptimyzask@gmail.com";
const FROM = "Uptimyzas Kitchen <orders@uptimyzaskitchen.com>";

type Line = { name: string; qty: number; unit_price: number };

const naira = (n: number) => "\u20A6" + Number(n).toLocaleString("en-NG");

// Stops customer text from being read as code inside the email
const safe = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#8B0000;color:#ffffff;padding:14px 28px;border-radius:6px;text-decoration:none;font-weight:bold">${label}</a></p>`;

async function send(key: string, to: string, subject: string, html: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify({
      from: FROM,
      to,
      reply_to: OWNER,
      subject,
      html: `<div style="font-family:Arial,sans-serif;font-size:16px;color:#2C2C2C;max-width:480px">${html}</div>`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) console.error("Email failed", res.status, await res.text());
}

// An email problem must never break a payment, so errors are only logged
export async function notifyPaid(orderId: string) {
  try {
    const { data: o, error } = await getAdminClient()
      .from("online_orders")
      .select("order_number, public_token, customer_name, customer_email, phone, items, total, notes, status")
      .eq("id", orderId)
      .single();
    if (error || !o) throw error;

    const list =
      "<ul>" +
      (o.items as Line[]).map((l) => `<li>${l.qty} x ${safe(l.name)} - ${naira(l.unit_price * l.qty)}</li>`).join("") +
      `</ul><p><b>Total paid: ${naira(o.total)}</b></p>`;

    const whatsapp = `https://wa.me/${String(o.phone).replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(
      `Hello ${o.customer_name}, this is Uptimyzas Kitchen about your order #${o.order_number}.`
    )}`;

    const jobs = [
      send(
        `owner-paid-${orderId}`,
        OWNER,
        `New paid order #${o.order_number} - ${naira(o.total)}`,
        (o.status === "cancelled" ? "<p><b>Warning: this order was cancelled before payment arrived. Refund it.</b></p>" : "") +
          `<h2>Order #${o.order_number}</h2><p>${safe(o.customer_name)}<br>${safe(o.phone)}</p>${list}` +
          (o.notes ? `<p>Note: ${safe(o.notes)}</p>` : "") +
          button(`${SITE}/admin/orders`, "Open orders") +
          `<p><a href="${whatsapp}">Message customer on WhatsApp</a></p>`
      ),
    ];

    if (o.customer_email && o.status !== "cancelled") {
      jobs.push(
        send(
          `customer-paid-${orderId}`,
          o.customer_email,
          `Order in! \u{1F525} #${o.order_number}`,
          `<h2>We've got it, ${safe(o.customer_name)}.</h2><p>Your hot meal is next in line.</p>${list}` +
            button(`${SITE}/track/${o.public_token}`, "Track my order")
        )
      );
    }
    await Promise.all(jobs);
  } catch (e) {
    console.error("Order email error", e);
  }
}