"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Send } from "lucide-react";
import { Input, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/client";

const schema = z.object({
  name: z.string().trim().min(2, "Your name is required.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  phone: z.string().trim().max(30).optional().default(""),
  subject: z.string().trim().min(3, "Add a subject.").max(120),
  message: z.string().trim().min(10, "Add a few more details.").max(2000),
});

export function ContactForm() {
  const [sent, setSent] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", subject: "", message: "" },
  });

  async function onSubmit(values) {
    try {
      const data = await apiFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setSent(data);
      reset();
      toast.success("Message sent to the restaurant team.");
    } catch (error) {
      toast.error(error.message);
    }
  }

  if (sent) {
    return (
      <div className="card p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h3 className="mt-4 font-display text-xl">Message received</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-charcoal-500">
          {sent.message}
        </p>
        <Button variant="outline" className="mt-5" onClick={() => setSent(null)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Your name" placeholder="Aisha Rahman" error={errors.name?.message} {...register("name")} />
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone (optional)" type="tel" placeholder="+92 (937) 555-0134" {...register("phone")} />
        <Input
          label="Subject"
          placeholder="Private dining enquiry"
          error={errors.subject?.message}
          {...register("subject")}
        />
      </div>
      <Textarea
        label="Message"
        rows={5}
        placeholder="Tell us about your event, party size, dietary needs…"
        error={errors.message?.message}
        {...register("message")}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-charcoal-400">
          We reply within one business day. For same-day bookings, please call.
        </p>
        <Button type="submit" loading={isSubmitting}>
          <Send className="h-4 w-4" /> Send message
        </Button>
      </div>
    </form>
  );
}
