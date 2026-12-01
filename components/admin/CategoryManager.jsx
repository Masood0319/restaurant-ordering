"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea, Checkbox, Select } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { apiFetch, errorMessage } from "@/lib/client";

const EMPTY = { name: "", description: "", image: "", sortOrder: 0, isActive: true };

export function CategoryManager({ categories }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  function openCreate() {
    setEditing("new");
    setForm(EMPTY);
  }

  function openEdit(category) {
    setEditing(category.id);
    setForm({
      name: category.name,
      description: category.description || "",
      image: category.image || "",
      sortOrder: category.sortOrder || 0,
      isActive: category.isActive !== false,
    });
  }

  function set(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    setSaving(true);
    const payload = {
      name: form.name,
      description: form.description,
      image: form.image,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
    };
    try {
      if (editing === "new") {
        await apiFetch("/api/categories", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Category created.");
      } else {
        await apiFetch(`/api/categories/${editing}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Category updated.");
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
      await apiFetch(`/api/categories/${deleting.id}`, { method: "DELETE" });
      toast.success(`${deleting.name} deleted.`);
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
          <Plus className="h-4 w-4" /> New category
        </Button>
      </div>

      {categories.length ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base min-w-[640px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Dishes</th>
                  <th>Visibility</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td className="text-xs text-charcoal-400">{category.sortOrder}</td>
                    <td>
                      <p className="font-semibold text-charcoal-800">{category.name}</p>
                      {category.description ? (
                        <p className="line-clamp-1 text-[11px] text-charcoal-400">
                          {category.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="text-xs text-charcoal-500">{category.slug}</td>
                    <td>{category.itemCount}</td>
                    <td>
                      <Select
                        value={category.isActive ? "active" : "hidden"}
                        onChange={async (event) => {
                          try {
                            await apiFetch(`/api/categories/${category.id}`, {
                              method: "PUT",
                              body: JSON.stringify({ isActive: event.target.value === "active" }),
                            });
                            toast.success("Visibility updated.");
                            router.refresh();
                          } catch (error) {
                            toast.error(errorMessage(error));
                          }
                        }}
                        className="w-32"
                        aria-label={`Visibility for ${category.name}`}
                      >
                        <option value="active">Active</option>
                        <option value="hidden">Hidden</option>
                      </Select>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEdit(category)}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleting(category)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Tags}
          title="No categories yet"
          description="Create categories such as Starters, Grills or Desserts before adding dishes."
          action={<Button onClick={openCreate}>Create category</Button>}
        />
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New category" : "Edit category"}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Name"
            value={form.name}
            onChange={(event) => set("name", event.target.value)}
            required
          />
          <Textarea
            label="Description"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Image URL"
              value={form.image}
              onChange={(event) => set("image", event.target.value)}
              placeholder="/images/biryani.jpg"
            />
            <Input
              label="Sort order"
              type="number"
              min="0"
              value={form.sortOrder}
              onChange={(event) => set("sortOrder", event.target.value)}
              hint="Lower numbers appear first."
            />
          </div>
          <Checkbox
            label="Visible on the public menu"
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
        title={`Delete ${deleting?.name || "this category"}?`}
        description={
          deleting?.itemCount
            ? `This category still has ${deleting.itemCount} dish${deleting.itemCount === 1 ? "" : "es"}. Move them to another category first.`
            : "The category will be removed permanently."
        }
        confirmLabel="Delete category"
      />
    </div>
  );
}
