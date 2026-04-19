import { create } from "zustand";
import { db, type LocalTag } from "../lib/db";
import { apiClient } from "../api/client";

interface TagsState {
  tags: LocalTag[];
  loadTagsFromCache: () => Promise<void>;
  createTag: (label: string, color: string) => Promise<LocalTag | null>;
  updateTag: (id: number, label?: string, color?: string) => Promise<void>;
  deleteTag: (id: number) => Promise<void>;
}

export const useTagsStore = create<TagsState>((set) => ({
  tags: [],

  loadTagsFromCache: async () => {
    const tags = await db.tags.toArray();
    set({ tags });
  },

  createTag: async (label, color) => {
    const { data } = await apiClient.POST("/api/v1/tags", {
      body: { label, color },
    });
    if (!data) return null;
    const tag: LocalTag = { id: data.id, label: data.label, color: data.color };
    await db.tags.put(tag);
    set((s) => ({ tags: [...s.tags, tag] }));
    return tag;
  },

  updateTag: async (id, label, color) => {
    const body: { label?: string; color?: string } = {};
    if (label !== undefined) body.label = label;
    if (color !== undefined) body.color = color;
    const { data } = await apiClient.PATCH("/api/v1/tags/{tag_id}", {
      params: { path: { tag_id: id } },
      body,
    });
    if (!data) return;
    const updated: LocalTag = { id: data.id, label: data.label, color: data.color };
    await db.tags.put(updated);
    set((s) => ({ tags: s.tags.map((t) => (t.id === id ? updated : t)) }));
  },

  deleteTag: async (id) => {
    await apiClient.DELETE("/api/v1/tags/{tag_id}", {
      params: { path: { tag_id: id } },
    });
    await db.tags.delete(id);
    set((s) => ({ tags: s.tags.filter((t) => t.id !== id) }));
  },
}));
