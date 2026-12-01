export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * All monetary values are derived from database prices, never from the client.
 */
export function calculateTotals({
  items,
  orderType,
  taxRate = 0,
  deliveryFee = 0,
  freeDeliveryThreshold = 0,
}) {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0)
  );
  const tax = roundMoney(subtotal * (Number(taxRate) / 100));
  const appliesDelivery = orderType === "delivery";
  const fee =
    appliesDelivery && !(freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold)
      ? roundMoney(deliveryFee)
      : 0;
  const totalAmount = roundMoney(subtotal + tax + fee);

  return { subtotal, tax, deliveryFee: fee, totalAmount };
}
