"use client";

import { forwardRef, useId } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function FieldError({ children }) {
  if (!children) return null;
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-red-600">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function FormField({ label, htmlFor, error, hint, required, children, className }) {
  return (
    <div className={className}>
      {label ? (
        <label className="label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="ml-0.5 text-burgundy-600">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <FieldError>{error}</FieldError> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef(function Input(
  { label, error, hint, className, id, required, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <input
        ref={ref}
        id={inputId}
        className={cn("input", error && "border-red-300 focus:border-red-500 focus:ring-red-500/10")}
        aria-invalid={error ? "true" : undefined}
        required={required}
        {...props}
      />
    </FormField>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, id, rows = 3, required, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn(
          "input min-h-[92px] resize-y",
          error && "border-red-300 focus:border-red-500 focus:ring-red-500/10"
        )}
        aria-invalid={error ? "true" : undefined}
        required={required}
        {...props}
      />
    </FormField>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, className, id, children, required, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <select
        ref={ref}
        id={inputId}
        className={cn(
          "input appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10",
          error && "border-red-300"
        )}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%237B7873' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")",
        }}
        aria-invalid={error ? "true" : undefined}
        required={required}
        {...props}
      >
        {children}
      </select>
    </FormField>
  );
});

export function Checkbox({ label, description, className, id, ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <label
      htmlFor={inputId}
      className={cn("flex cursor-pointer items-start gap-3 text-sm text-charcoal-700", className)}
    >
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-charcoal-300 text-burgundy-600 focus:ring-burgundy-500"
        {...props}
      />
      <span>
        <span className="font-medium text-charcoal-800">{label}</span>
        {description ? <span className="mt-0.5 block text-xs text-charcoal-400">{description}</span> : null}
      </span>
    </label>
  );
}

export function FormActions({ children, className }) {
  return <div className={cn("flex flex-wrap items-center gap-3", className)}>{children}</div>;
}
