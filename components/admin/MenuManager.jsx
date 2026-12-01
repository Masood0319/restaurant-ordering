"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input, Select, Textarea, Checkbox } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { apiFetch, errorMessage } from "@/lib/client";
import { cn, formatCurrency } from "@/lib/utils";

const EMPTY = {
  name: "",
  description: "",
  price: "",
  category: "",
  image: "",
  ingredients: "",
  preparationTime: 20,
  calories: "",
  isVegetarian: false,
  isAvailable: true,
  popularity: 0,
};

function toForm(item) {
  return {
    name: item.name,
    description: item.description,
    price: String(item.price),
    category: item.category?.id || "",
    image: item.image || "",
    ingredients: (item.ingredients || []).join(", "),
    preparationTime: item.preparationTime || 20,
    calories: item.calories ?? "",
    isVegetarian: Boolean(item.isVegetarian),
    isAvailable: Boolean(item.isAvailable),
    popularity: item.popularity || 0,
  };
}

export function MenuManager({ items, categories, currency, uploadsEnabled }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState("");

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        (item.category?.name || "").toLowerCase().includes(term)
    );
  }, [items, search]);

  function openCreate() {
    setEditing("new");
    setForm({ ...EMPTY, category: categories[0]?.id || "" });
  }

  function openEdit(item) {
    setEditing(item.id);
    setForm(toForm(item));
  }

  function set(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function uploadFile(file) {
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await apiFetch("/api/upload", { method: "POST", body });
      set("image", data.url);
      toast.success("Image uploaded.");
    } catch (error) {
      toast.error(`${error.message} Paste an image URL instead.`);
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        category: form.category,
        image: form.image,
        ingredients: form.ingredients
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean),
        preparationTime: Number(form.preparationTime) || 20,
        isVegetarian: form.isVegetarian,
        isAvailable: form.isAvailable,
        popularity: Number(form.popularity) || 0,
      };
      if (form.calories !== "") payload.calories = Number(form.calories);

      if (editing === "new") {
        await apiFetch("/api/menu", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Dish added to the menu.");
      } else {
        await apiFetch(`/api/menu/${editing}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success("Dish updated.");
      }
      setEditing(null);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item) {
    setBusyId(item.id);
    try {
      await apiFetch(`/api/menu/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      toast.success(`${item.name} is now ${item.isAvailable ? "unavailable" : "available"}.`);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId("");
    }
  }

  async function remove() {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiFetch(`/api/menu/${deleting.id}`, { method: "DELETE" });
      toast.success(`${deleting.name} removed.`);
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
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search dishes"
            className="h-10 w-full rounded-xl border border-charcoal-200 bg-white pl-9 pr-3 text-sm"
          />
        </div>
        <span className="text-xs text-charcoal-400">{visible.length} dishes</span>
        <Button size="sm" className="ml-auto" onClick={openCreate} disabled={!categories.length}>
          <Plus className="h-4 w-4" /> New dish
        </Button>
      </div>

      {visible.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <article key={item.id} className="card overflow-hidden">
              <div className="relative h-36 w-full bg-cream-100">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                    unoptimized={!item.image.startsWith("/")}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-charcoal-300">
                    No image
                  </div>
                )}
                <span
                  className={cn(
                    "absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                    item.isAvailable
                      ? "bg-emerald-600 text-white"
                      : "bg-charcoal-800 text-cream-100"
                  )}
                >
                  {item.isAvailable ? "Available" : "Hidden"}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-charcoal-900">{item.name}</p>
                    <p className="text-xs text-charcoal-400">{item.category?.name || "—"}</p>
                  </div>
                  <p className="font-display text-lg text-burgundy-700">
                    {formatCurrency(item.price, currency)}
                  </p>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-charcoal-500">
                  {item.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.isVegetarian ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                      Veg
                    </span>
                  ) : null}
                  <span className="rounded-full bg-charcoal-50 px-2 py-0.5 text-[10px] text-charcoal-500">
                    {item.preparationTime} min
                  </span>
                  {item.calories ? (
                    <span className="rounded-full bg-charcoal-50 px-2 py-0.5 text-[10px] text-charcoal-500">
                      {item.calories} kcal
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-charcoal-100 pt-3">
                  <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={busyId === item.id}
                    onClick={() => toggleAvailability(item)}
                  >
                    {item.isAvailable ? "Hide" : "Show"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-red-600 hover:bg-red-50"
                    onClick={() => setDeleting(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Search}
          title={search ? "No dishes match" : "No dishes yet"}
          description={
            search
              ? "Try another name or category."
              : "Add your first dish — it appears on the public menu immediately."
          }
          action={
            !search ? (
              <Button onClick={openCreate} disabled={!categories.length}>
                <Plus className="h-4 w-4" /> New dish
              </Button>
            ) : null
          }
        />
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New dish" : "Edit dish"}
        description="Prices are stored in the database and used for every order total."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving} disabled={uploading}>
              {editing === "new" ? "Create dish" : "Save changes"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
            <Input
              label="Dish name"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              required
            />
            <Input
              label="Price"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={(event) => set("price", event.target.value)}
              required
            />
          </div>

          <Textarea
            label="Description"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            rows={3}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(event) => set("category", event.target.value)}
              required
            >
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Input
              label="Preparation time (minutes)"
              type="number"
              min="1"
              max="240"
              value={form.preparationTime}
              onChange={(event) => set("preparationTime", event.target.value)}
            />
          </div>

          <div className="rounded-xl border border-charcoal-100 p-3.5">
            <p className="label">Image</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="input"
                value={form.image}
                onChange={(event) => set("image", event.target.value)}
                placeholder="/images/biryani.jpg or https://…"
              />
              <label
                className={cn(
                  "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-charcoal-200 px-4 text-xs font-semibold",
                  uploadsEnabled ? "hover:bg-charcoal-50" : "cursor-not-allowed opacity-50"
                )}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading ? "Uploading…" : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  disabled={!uploadsEnabled || uploading}
                  onChange={(event) => uploadFile(event.target.files?.[0])}
                />
              </label>
            </div>
            <p className="hint">
              {uploadsEnabled
                ? "Uploads go to Cloudinary. You can also paste any image path or URL."
                : "Cloudinary is not configured, so paste an image path or URL (for example /images/pasta.jpg)."}
            </p>
          </div>

          <Input
            label="Ingredients"
            value={form.ingredients}
            onChange={(event) => set("ingredients", event.target.value)}
            placeholder="Basmati rice, saffron, lamb, yoghurt"
            hint="Separate ingredients with commas."
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Calories (optional)"
              type="number"
              min="0"
              value={form.calories}
              onChange={(event) => set("calories", event.target.value)}
            />
            <Input
              label="Popularity score"
              type="number"
              min="0"
              value={form.popularity}
              onChange={(event) => set("popularity", event.target.value)}
              hint="Higher sorts earlier when ordering by popular."
            />
            <div className="space-y-3 pt-1">
              <Checkbox
                label="Vegetarian"
                checked={form.isVegetarian}
                onChange={(event) => set("isVegetarian", event.target.checked)}
              />
              <Checkbox
                label="Available"
                description="Guests can add it to an order."
                checked={form.isAvailable}
                onChange={(event) => set("isAvailable", event.target.checked)}
              />
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={saving}
        title={`Delete ${deleting?.name || "this dish"}?`}
        description="The dish is removed from the menu, and its reviews are deleted. Past orders keep their saved name and price."
        confirmLabel="Delete dish"
        cancelLabel="Keep dish"
      />
    </div>
  );
}
