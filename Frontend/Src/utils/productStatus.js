export function normalizeProductStatus(product) {
  const raw =
    (typeof product === "string" ? product : undefined) ??
    product?.status ??
    product?.availability ??
    product?.Status ??
    "";

  const value = String(raw).trim();
  const lowered = value.toLowerCase();

  if (lowered === "sold out" || lowered === "soldout") return "Sold";
  if (lowered === "sold") return "Sold";
  if (lowered === "reserved") return "Reserved";
  if (lowered === "available") return "Available";

  return "Available";
}

export function getProductStatusLabel(status) {
  const normalized = normalizeProductStatus(status);
  if (normalized === "Sold") return "Sold Out";
  return normalized;
}

