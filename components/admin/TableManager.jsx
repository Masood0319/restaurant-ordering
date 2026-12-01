"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input, Select, Textarea, Checkbox } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { apiFetch, errorMessage } from "@/lib/client";

const EMPTY = {
  tableNumber: "",
  capacity: 2,
  section: "Main Dining",
  status: "available",
  isActive: true,
  description: "",
};

const SECTIONS = ["Main Dining", "Terrace", "Private Room", "Bar", "Garden"];

export function TableManager({ tables }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  function openCreate() {
    setEditing("new");
    setForm(EMPTY);
  }

  function openEdit(table) {
    setEditing(table.id);
    setForm({
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      section: table.section,
      status: table.status,
      isActive: table.isActive,
      description: table.description || "",
    });
  }

  function set(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    setSaving(true);
    const payload = {
      tableNumber: form.tableNumber,
      capacity: Number(form.capacity),
      section: form.section,
      status: form.status,
      isActive: form.isActive,
      description: form.description,
    };
    try {
      if (editing === "new") {
        await apiFetch("/api/tables", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Table created.");
      } else {
        await apiFetch(`/api/tables/${editing}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success("Table updated.");
      }
      setEditing(null);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setSaving(true);
    try {
      const data = await apiFetch(`/api/tables/${deleting.id}`, { method: "DELETE" });
      toast.success(
        data?.deactivated
          ? `Table ${deleting.tableNumber} deactivated to keep its reservation history.`
          : `Table ${deleting.tableNumber} deleted.`
      );
      setDeleting(null);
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
          <Plus className="h-4 w-4" /> New table
        </Button>
      </div>

      {tables.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tables.map((table) => (
            <article key={table.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-2xl text-charcoal-900">
                    Table {table.tableNumber}
                  </p>
                  <p className="text-xs text-charcoal-500">
                    {table.section} · seats {table.capacity}
                  </p>
                </div>
                <StatusBadge status={table.status} />
              </div>
              {table.description ? (
                <p className="mt-2 line-clamp-2 text-xs text-charcoal-500">{table.description}</p>
              ) : null}
              {!table.isActive ? (
                <p className="mt-2 inline-flex rounded-full bg-charcoal-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-charcoal-500">
                  Inactive — hidden from booking
                </p>
              ) : null}
              <div className="mt-4 flex gap-1.5 border-t border-charcoal-100 pt-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(table)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-red-600 hover:bg-red-50"
                  onClick={() => setDeleting(table)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={LayoutGrid}
          title="No tables yet"
          description="Add tables so guests can reserve and staff can manage the room."
          action={<Button onClick={openCreate}>Add the first table</Button>}
        />
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New table" : `Edit table ${form.tableNumber}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              Save table
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Table number"
              value={form.tableNumber}
              onChange={(event) => set("tableNumber", event.target.value)}
              required
            />
            <Input
              label="Seats"
              type="number"
              min="1"
              max="40"
              value={form.capacity}
              onChange={(event) => set("capacity", event.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="table-section">
                Section
              </label>
              <input
                id="table-section"
                className="input"
                list="table-sections"
                value={form.section}
                onChange={(event) => set("section", event.target.value)}
              />
              <datalist id="table-sections">
                {SECTIONS.map((section) => (
                  <option key={section} value={section} />
                ))}
              </datalist>
            </div>
            <Select
              label="Live status"
              value={form.status}
              onChange={(event) => set("status", event.target.value)}
            >
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="occupied">Occupied</option>
              <option value="cleaning">Cleaning</option>
            </Select>
          </div>
          <Textarea
            label="Notes"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            placeholder="Window seat, quieter corner, accessible…"
          />
          <Checkbox
            label="Active and bookable"
            description="Inactive tables keep their history but are hidden from new bookings."
            checked={form.isActive}
            onChange={(event) => set("isActive", event.target.checked)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={saving}
        title={`Remove table ${deleting?.tableNumber || ""}?`}
        description="Active reservations must be moved first. Tables with reservation history are deactivated instead of deleted, so past bookings stay intact."
        confirmLabel="Remove table"
      />
    </div>
  );
}
