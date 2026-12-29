import { getAdminClient } from "./supabase-admin";
import { actionLink, ACTIONS, Action } from "./actions";

const SITE = "https://www.uptimyzaskitchen.com";
const OWNER = "uptimyzask@gmail.com";
const FROM = "Uptimyzas Kitchen <orders@uptimyzaskitchen.com>";

type Line = { name: string; qty: number; unit_price: number };

const naira = (n: number) => "\u20A6" + Number(n).toLocaleString("en-NG");

// Stops customer text from being read as code inside the email
const safe = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr><td bgcolor="#8B0000" style="border-radius:6px"><a href="${href}" style="display:inline-block;padding:15px 32px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px">${label}</a></td></tr></table>`;

// The branded frame around every email
const layout = (preview: string, content: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F4F4F4">
<div style="display:none;max-height:0;overflow:hidden">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F4F4F4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:520px;font-family:Rubik,Arial,Helvetica,sans-serif;color:#2C2C2C;font-size:16px;line-height:1.5">
<tr><td align="center" bgcolor="#ffffff" style="padding:16px 24px 8px;border-top:6px solid #8B0000">
<img src="${SITE}/logo.png" width="112" height="112" alt="Uptimyzas Kitchen" style="display:block;border:0">
<div style="font-size:20px;font-weight:bold">Uptimyzas Kitchen</div></td></tr>
<tr><td style="padding:24px 28px 32px">${content}</td></tr>
<tr><td align="center" bgcolor="#8B0000" style="padding:22px 24px;color:#ffffff;font-size:13px;line-height:1.7">
<b>Good food, served fast.</b><br>Beside Eric photoshop, opposite Adeyemi Federal University of Education, Ondo<br>
Open every day, 6am to 10pm<br>
<a href="tel:+2348155423980" style="color:#ffffff">0815 542 3980</a> &nbsp; <a href="https://www.google.com/maps/dir/?api=1&amp;destination=7.075771,4.827412" style="color:#ffffff">Get directions</a>
</td></tr></table></td></tr></table></body></html>`;

// Buttons shown to you, based on the order stage
const NEXT: Record<string, Action[]> = {
  received: ["accept", "refund"],
  cooking: ["ready", "refund"],
  ready: ["collected", "refund"],
};

const ownerButtons = (orderId: string, status: string) =>
  (NEXT[status] ?? [])
    .map((a) =>
      a === "refund"
        ? `<p style="margin:20px 0"><a href="${actionLink(SITE, orderId, a)}" style="display:inline-block;padding:12px 24px;border:2px solid #8B0000;border-radius:6px;color:#8B0000;text-decoration:none;font-weight:bold">${ACTIONS[a].label}</a></p>`
        : button(actionLink(SITE, orderId, a), ACTIONS[a].label)
    )
    .join("");

// Same subject for one order keeps your emails in one conversation
const ownerSubject = (n: number) => `Order #${n} - Uptimyzas Kitchen`;

const heading = (text: string) => `<h1 style="margin:0 0 8px;font-size:26px;line-height:1.25">${text}</h1>`;

const receipt = (lines: Line[], total: number) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;border-top:1px solid #E5E5E5">` +
  lines
    .map(
      (l) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #E5E5E5">${l.qty} x ${safe(l.name)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #E5E5E5;white-space:nowrap">${naira(l.unit_price * l.qty)}</td></tr>`
    )
    .join("") +
  `<tr><td style="padding:14px 0;font-weight:bold">Total paid</td><td align="right" style="padding:14px 0;font-weight:bold;font-size:20px;color:#8B0000">${naira(total)}</td></tr></table>`;

async function send(key: string, to: string, subject: string, html: string, thread?: string) {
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
      html,
      headers: thread ? { "In-Reply-To": thread, References: thread } : undefined,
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

    const list = receipt(o.items as Line[], o.total);

    const whatsapp = `https://wa.me/${String(o.phone).replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(
      `Hello ${o.customer_name}, this is Uptimyzas Kitchen about your order #${o.order_number}.`
    )}`;

    const jobs = [
      send(
        `owner-paid-${orderId}`,
        OWNER,
        ownerSubject(o.order_number),
        layout(
          `${safe(o.customer_name)} paid ${naira(o.total)}`,
          (o.status === "cancelled" ? "<p><b>Warning: this order was cancelled before payment arrived. Refund it.</b></p>" : "") +
            heading(`New order #${o.order_number}`) +
            `<p style="margin:0">${safe(o.customer_name)}<br>${safe(o.phone)}</p>` +
            (o.notes ? `<p><b>Note:</b> ${safe(o.notes)}</p>` : "") +
            list +
            ownerButtons(orderId, o.status) +
            `<p><a href="${whatsapp}" style="color:#8B0000">Message customer on WhatsApp</a></p>`
        ),
        `<order-${orderId}@uptimyzaskitchen.com>`
      ),
    ];

    if (o.customer_email && o.status !== "cancelled") {
      jobs.push(
        send(
          `customer-paid-${orderId}`,
          o.customer_email,
          `Order in! \u{1F525} #${o.order_number}`,
          layout(
            "Your hot meal is next in line.",
            heading(`We've got it, ${safe(o.customer_name)}.`) +
              `<p style="margin:0">Your hot meal is next in line.</p>` +
              list +
              button(`${SITE}/track/${o.public_token}`, "Track my order")
          )
        )
      );
    }
    await Promise.all(jobs);
  } catch (e) {
    console.error("Order email error", e);
  }
}

// Emails sent after you tap a button
export async function notifyStatus(orderId: string, status: string) {
  try {
    const { data: o, error } = await getAdminClient()
      .from("online_orders")
      .select("order_number, public_token, customer_name, customer_email, total")
      .eq("id", orderId)
      .single();
    if (error || !o) throw error;

    const name = safe(o.customer_name);
    const messages: Record<string, { subject: string; title: string; text: string }> = {
      cooking: { subject: "It's cooking \u{1F372}", title: `It's cooking, ${name}!`, text: "Your food is on the fire. Get ready to chop!" },
      ready: { subject: "It's ready! Come and get it \u{1F60B}", title: "It's ready!", text: "Hot and waiting for you at Uptimyzas Kitchen." },
      completed: { subject: "Enjoy your meal \u2764\uFE0F", title: `Enjoy, ${name}!`, text: "Thank you for choosing us. See you again soon!" },
      cancelled: { subject: "Your order was cancelled", title: "Your order was cancelled", text: `Sorry about this, ${name}. Your refund of ${naira(o.total)} has been started.` },
    };
    const m = messages[status];
    const jobs: Promise<void>[] = [];

    if (m && o.customer_email) {
      jobs.push(
        send(
          `customer-${status}-${orderId}`,
          o.customer_email,
          `${m.subject} #${o.order_number}`,
          layout(m.text, heading(m.title) + `<p style="margin:0">${m.text}</p>` + button(`${SITE}/track/${o.public_token}`, "Track my order"))
        )
      );
    }

    if (NEXT[status]) {
      const title = status === "cooking" ? "Cooking now" : "Ready for pickup";
      jobs.push(
        send(
          `owner-${status}-${orderId}`,
          OWNER,
          ownerSubject(o.order_number),
          layout(title, heading(`${title}: #${o.order_number}`) + `<p style="margin:0">${name}</p>` + ownerButtons(orderId, status)),
          `<order-${orderId}@uptimyzaskitchen.com>`
        )
      );
    }
    await Promise.all(jobs);
  } catch (e) {
    console.error("Status email error", e);
  }
}