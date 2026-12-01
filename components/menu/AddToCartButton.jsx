"use client";

import { useState } from "react";
import { Check, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/context/CartProvider";

export function AddToCartButton({
  item,
  quantity = 1,
  disabled = false,
  size = "sm",
  variant = "primary",
  label = "Add",
  className,
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    if (disabled) return;
    add(
      {
        id: item._id || item.id,
        name: item.name,
        price: item.price,
        image: item.image,
      },
      quantity
    );
    toast.success(`${item.name} added to your cart`);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={handleAdd}
      disabled={disabled}
      className={className}
      aria-label={`Add ${item.name} to cart`}
    >
      {added ? (
        <Check className="h-4 w-4" />
      ) : disabled ? (
        <ShoppingBag className="h-4 w-4" />
      ) : (
        <Plus className="h-4 w-4" />
      )}
      {added ? "Added" : disabled ? "Unavailable" : label}
    </Button>
  );
}
