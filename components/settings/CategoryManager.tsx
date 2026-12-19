"use client";

import { useState } from "react";
import { Trash2, Pencil, Plus, RotateCcw, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useTransactionStore } from "@/lib/store/transactions";
import * as Icons from "lucide-react";

export function CategoryManager() {
  const categories = useTransactionStore((s) => s.categories);
  const addCategory = useTransactionStore((s) => s.addCategory);
  const updateCategory = useTransactionStore((s) => s.updateCategory);
  const removeCategory = useTransactionStore((s) => s.removeCategory);
  const resetCategories = useTransactionStore((s) => s.resetCategories);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [newName, setNewName] = useState("");

  function startEdit(id: string, current: string) {
    setEditingId(id);
    setEditValue(current);
  }

  function saveEdit(id: string) {
    const v = editValue.trim();
    if (!v) return;
    updateCategory(id, { name: v });
    setEditingId(null);
    toast.success("Đã cập nhật danh mục");
  }

  function handleAdd() {
    const name = newName.trim();
    if (!name) {
      toast.error("Nhập tên danh mục");
      return;
    }
    addCategory({
      id: `custom_${Date.now()}`,
      name,
      icon: "MoreHorizontal",
      color: "#6B7280",
      isDefault: false,
    });
    setNewName("");
    toast.success(`Đã thêm danh mục "${name}"`);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Xóa danh mục "${name}"?\n\nGiao dịch cũ vẫn giữ tên danh mục này.`)) return;
    removeCategory(id);
    toast.success(`Đã xóa "${name}"`);
  }

  function handleReset() {
    if (!confirm("Khôi phục danh mục mặc định?\n\nCác danh mục tự tạo sẽ bị xóa.")) return;
    resetCategories();
    toast.success("Đã khôi phục danh mục mặc định");
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[hsl(var(--foreground))]">
          Quản lý danh mục
        </h2>
        <button
          type="button"
          onClick={handleReset}
          className="soft-press flex min-h-10 items-center gap-2 rounded-full px-3 text-xs font-semibold text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
        >
          <RotateCcw size={12} /> Mặc định
        </button>
      </div>

      <ul className="space-y-2">
        {categories.map((cat) => {
          const Icon = (Icons as any)[cat.icon] ?? Icons.MoreHorizontal;
          const isEditing = editingId === cat.id;
          return (
            <li
              key={cat.id}
              // ✅ Sửa màu nền và viền cho thẻ
              className="flex min-h-14 items-center gap-3 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/80 p-2.5"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: cat.color + "22", color: cat.color }}
              >
                <Icon size={16} />
              </div>

              {isEditing ? (
                <input
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEdit(cat.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 py-2 text-sm text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))]"
                />
              ) : (
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-[hsl(var(--foreground))]">
                  {cat.name}
                  {cat.isDefault && (
                    <span className="ml-1 text-[10px] text-[hsl(var(--muted-foreground))]">
                      (mặc định)
                    </span>
                  )}
                </span>
              )}

              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={() => saveEdit(cat.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-green-600 hover:bg-green-50 dark:hover:bg-green-950/40"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => startEdit(cat.id, cat.name)}
                    aria-label={`Sửa danh mục ${cat.name}`}
                    className="soft-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[hsl(var(--primary-strong))] hover:bg-[hsl(var(--accent))]"
                  >
                    <Pencil size={14} />
                  </button>
                  {!cat.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id, cat.name)}
                      aria-label={`Xóa danh mục ${cat.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Tên danh mục mới..."
          className="min-w-0 flex-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 py-2 text-sm text-[hsl(var(--foreground))]"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="gradient-primary soft-press flex min-h-11 items-center gap-1 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:brightness-105"
        >
          <Plus size={14} /> Thêm
        </button>
      </div>
    </div>
  );
}
