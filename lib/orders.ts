// Flip this to true (and set a fee) once delivery areas are decided.
export const DELIVERY_ENABLED = false;
export const DELIVERY_FEE = 0;

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Accepts 080..., 081..., 090..., +234..., 234... and returns the 11-digit local form.
export function normalizeNigerianPhone(input: string): string | null {
  let d = input.replace(/[^\d]/g, "");
  if (d.startsWith("234") && d.length === 13) d = "0" + d.slice(3);
  return /^0[789][01]\d{8}$/.test(d) ? d : null;
}