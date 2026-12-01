"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, ShieldCheck, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input, Select, Checkbox } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { apiFetch, errorMessage } from "@/lib/client";
import { formatDate, initials } from "@/lib/utils";

const EMPTY = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  role: "staff",
  isActive: true,
  resetPassword: "",
};

export function StaffManager({ team, currentUserId }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing("new");
    setForm(EMPTY);
  }

  function openEdit(member) {
    setEditing(member.id);
    setForm({
      fullName: member.fullName,
      email: member.email,
      phone: member.phone || "",
      password: "",
      role: member.role,
      isActive: member.isActive,
      resetPassword: "",
    });
  }

  function set(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      if (editing === "new") {
        await apiFetch("/api/users", {
          method: "POST",
          body: JSON.stringify({
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            password: form.password,
            role: form.role,
          }),
        });
        toast.success("Account created. The team member must set a new password on first sign-in.");
      } else {
        const payload = {
          fullName: form.fullName,
          phone: form.phone,
          role: form.role,
          isActive: form.isActive,
        };
        if (form.resetPassword) payload.password = form.resetPassword;
        await apiFetch(`/api/users/${editing}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Account updated.");
      }
      setEditing(null);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New account
        </Button>
      </div>

      {team.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {team.map((member) => (
            <article key={member.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-charcoal-900 text-xs font-bold text-cream-100">
                  {initials(member.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-charcoal-900">{member.fullName}</p>
                  <p className="truncate text-xs text-charcoal-400">{member.email}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={member.role === "admin" ? "burgundy" : "gold"}>{member.role}</Badge>
                    {member.isActive ? (
                      <Badge tone="green">Active</Badge>
                    ) : (
                      <Badge tone="red">Disabled</Badge>
                    )}
                    {member.mustChangePassword ? <Badge tone="amber">Password reset</Badge> : null}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-charcoal-400">
                {member.phone || "No phone"} · joined {formatDate(member.createdAt)}
              </p>
              <div className="mt-4 border-t border-charcoal-100 pt-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(member)}>
                  <Pencil className="h-3.5 w-3.5" /> Manage
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={UserCog}
          title="No team accounts"
          description="Create staff logins for the floor and kitchen team."
          action={<Button onClick={openCreate}>Create account</Button>}
        />
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New team account" : "Manage account"}
        description={
          editing === "new"
            ? "The account holder will be asked to choose their own password on first sign-in."
            : "Role changes take effect on the next request. Passwords are never revealed."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              {editing === "new" ? "Create account" : "Save changes"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={form.fullName}
              onChange={(event) => set("fullName", event.target.value)}
              required
            />
            <Input
              label="Contact number"
              type="tel"
              value={form.phone}
              onChange={(event) => set("phone", event.target.value)}
              placeholder="Optional"
            />
          </div>

          <Input
            label="Email address"
            type="email"
            value={form.email}
            onChange={(event) => set("email", event.target.value)}
            disabled={editing !== "new"}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Role"
              value={form.role}
              onChange={(event) => set("role", event.target.value)}
            >
              <option value="staff">Staff</option>
              <option value="admin">Administrator</option>
            </Select>
            {editing === "new" ? (
              <Input
                label="Temporary password"
                type="text"
                value={form.password}
                onChange={(event) => set("password", event.target.value)}
                hint="At least 8 characters with a letter and a number."
                required
              />
            ) : (
              <Input
                label="Set a new password"
                type="text"
                value={form.resetPassword}
                onChange={(event) => set("resetPassword", event.target.value)}
                placeholder="Leave blank to keep current"
                hint="Setting a password signs the account out everywhere."
              />
            )}
          </div>

          {editing !== "new" ? (
            <Checkbox
              label="Account is active"
              description={
                editing === currentUserId
                  ? "You cannot deactivate your own account."
                  : "Disabled accounts cannot sign in."
              }
              checked={form.isActive}
              disabled={editing === currentUserId}
              onChange={(event) => set("isActive", event.target.checked)}
            />
          ) : null}

          <p className="flex items-center gap-1.5 rounded-xl bg-cream-50 px-3.5 py-2.5 text-[11px] text-charcoal-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Roles are enforced on every API route, not just in the interface.
          </p>
        </div>
      </Modal>
    </div>
  );
}
