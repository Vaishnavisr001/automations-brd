// settings.service.ts
import { Injectable } from '@angular/core';
import { TocItem, User } from './models';
import { DEFAULT_BRD_TEMPLATE, BrdTemplateItem } from '../data/brd-template.data';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private TOC_KEY = 'app_brd_toc_v2';
  private USERS_KEY = 'app_brd_users_v2';

  constructor() {
    if (!localStorage.getItem(this.TOC_KEY)) {
      // Convert BrdTemplateItem[] to TocItem[]
      const converted = DEFAULT_BRD_TEMPLATE.map(item => ({
        ...item,
        parentId: item.parentId ?? null
      }));
      localStorage.setItem(this.TOC_KEY, JSON.stringify(converted));
    }
    if (!localStorage.getItem(this.USERS_KEY)) {
      localStorage.setItem(this.USERS_KEY, JSON.stringify([]));
    }
  }

  // TOC methods
  getToc(): TocItem[] {
    try {
      return JSON.parse(localStorage.getItem(this.TOC_KEY) || '[]') as TocItem[];
    } catch {
      // Convert BrdTemplateItem[] to TocItem[] as fallback
      return DEFAULT_BRD_TEMPLATE.map(item => ({
        ...item,
        parentId: item.parentId ?? null
      }));
    }
  }

  saveToc(items: TocItem[]) {
    localStorage.setItem(this.TOC_KEY, JSON.stringify(items));
  }

  // Auto-numbering
  generateNextId(parentId?: string | null): string {
    const toc = this.getToc();
    if (!parentId) {
      const top = toc.filter(t => !t.parentId);
      const nums = top.map(t => Number(t.id)).filter(n => !isNaN(n));
      const next = nums.length ? Math.max(...nums) + 1 : 1;
      return String(next);
    } else {
      // children: parentId like "1", produce "1.1", "1.2"...
      const children = toc.filter(t => t.parentId === parentId);
      const decimals = children.map(c => {
        const parts = String(c.id).split('.');
        return Number(parts[1] || 0);
      }).filter(n => !isNaN(n));
      const next = decimals.length ? Math.max(...decimals) + 1 : 1;
      return `${parentId}.${next}`;
    }
  }

  addTocItem(title: string, prompt: string, parentId?: string | null, isDefault = false): TocItem {
    const toc = this.getToc();
    const id = this.generateNextId(parentId ?? null);
    const item: TocItem = { id, title, parentId: parentId ?? null, prompt, isDefault };
    toc.push(item);
    this.saveToc(toc);
    return item;
  }

  updateTocItem(id: string, fields: Partial<TocItem>) {
    const toc = this.getToc();
    const i = toc.findIndex(t => t.id === id);
    if (i === -1) return null;
    toc[i] = { ...toc[i], ...fields };
    this.saveToc(toc);
    return toc[i];
  }

  deleteTocItem(id: string) {
    let toc = this.getToc();
    // remove id and its children recursively
    const toRemove = new Set<string>();
    const mark = (x: string) => {
      toRemove.add(x);
      toc.filter(t => t.parentId === x).forEach(c => mark(c.id));
    };
    mark(id);
    toc = toc.filter(t => !toRemove.has(t.id));
    this.saveToc(toc);
  }

  // USERS methods
  getUsers(): User[] {
    try {
      return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]') as User[];
    } catch {
      return [];
    }
  }

  saveUsers(users: User[]) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  }

  addUser(u: User) {
    const users = this.getUsers();
    users.push(u);
    this.saveUsers(users);
  }

  updateUser(id: number, fields: Partial<User>) {
    const users = this.getUsers();
    const idx = users.findIndex(x => x.id === id);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...fields };
    this.saveUsers(users);
    return users[idx];
  }

  deleteUser(id: number) {
    const users = this.getUsers().filter(u => u.id !== id);
    this.saveUsers(users);
  }

  // import/export helpers for JSON (Excel handled by excel.service)
  exportTocJson(): string {
    return JSON.stringify(this.getToc(), null, 2);
  }

  importTocJson(json: string): boolean {
    try {
      const parsed = JSON.parse(json) as TocItem[];
      if (!Array.isArray(parsed)) throw new Error('Invalid JSON');
      this.saveToc(parsed);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }
}