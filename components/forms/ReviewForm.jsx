"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { StarInput } from "@/components/common/Stars";
import { Textarea } from "@/components/ui/Field";
import { apiFetch } from "@/lib/client";

export function ReviewForm({ menuItemId }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    if (comment.trim().length < 5) {
      setError("Tell us a little more about your experience.");
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ menuItem: menuItemId, rating, comment }),
      });
      toast.success("Thank you — your review is published.");
      setComment("");
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-charcoal-100 bg-cream-50/60 p-5">
      <h3 className="text-base font-semibold text-charcoal-900">Share your experience</h3>
      <p className="mt-1 text-xs text-charcoal-400">
        You ordered this dish, so your review will show as a verified visit.
      </p>

      <div className="mt-4">
        <span className="label">Your rating</span>
        <StarInput value={rating} onChange={setRating} disabled={loading} />
      </div>

      <Textarea
        className="mt-4"
        label="Your review"
        placeholder="What did you enjoy? How was the seasoning, portion and service?"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        error={error}
        maxLength={600}
        disabled={loading}
      />

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-charcoal-400">{comment.length}/600</span>
        <Button type="submit" loading={loading}>
          Publish review
        </Button>
      </div>
    </form>
  );
}
