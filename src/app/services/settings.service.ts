// settings.service.ts
// Provides CRUD, auto-numbering, persistence, import/export for BRD template and user management.

import { Injectable } from '@angular/core';
import { BrdTemplateItem, DEFAULT_BRD_TEMPLATE } from '../data/brd-template.data';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private TOC_KEY = 'app_brd_toc_v1';
  private USERS_KEY = 'app_brd_users_v1';

  constructor() {
    // initialize if missing
    if (!localStorage.getItem(this.TOC_KEY)) {
      localStorage.setItem(this.TOC_KEY, JSON.stringify(DEFAULT_BRD_TEMPLATE));
    }
    if (!localStorage.getItem(this.USERS_KEY)) {
      localStorage.setItem(this.USERS_KEY, JSON.stringify([]));
    }
  }

  // ---------- TOC (Template) ----------
  getToc(): BrdTemplateItem[] {
    try {
      return JSON.parse(localStorage.getItem(this.TOC_KEY) || '[]') as BrdTemplateItem[];
    } catch {
      return [...DEFAULT_BRD_TEMPLATE];
    }
  }

  saveToc(items: BrdTemplateItem[]) {
    localStorage.setItem(this.TOC_KEY, JSON.stringify(items));
  }

  // Auto-numbering: compute next id under parent (B style)
  // top-level -> X.0 (1.0, 2.0, 3.0)
  // subsection -> parentPrefix.Y (1.1, 1.2, ...)
  generateNextId(parentId?: string | null): string {
    const toc = this.getToc();
    if (!parentId) {
      // top-level: find integer prefixes (1.0 -> 1)
      const top = toc.filter(t => !t.parentId);
      const nums = top.map(t => parseInt(String(t.id).split('.')[0], 10)).filter(n => !isNaN(n));
      const next = nums.length ? Math.max(...nums) + 1 : 1;
      return `${next}.0`;
    } else {
      // subsection: find children of parent and compute next decimal
      const children = toc.filter(t => t.parentId === parentId);
      const base = String(parentId).split('.')[0]; // '1' from '1.0'
      // existing decimals
      const decimals = children.map(c => {
        const parts = String(c.id).split('.');
        return parts.length > 1 ? parseInt(parts[1], 10) : 0;
      }).filter(n => !isNaN(n));
      const nextDec = decimals.length ? Math.max(...decimals) + 1 : 1;
      return `${base}.${nextDec}`;
    }
  }

  addTocItem(title: string, prompt: string, parentId?: string | null, isDefault = false) {
    const toc = this.getToc();
    const id = this.generateNextId(parentId ?? null);
    const item: BrdTemplateItem = { id, title, parentId: parentId ?? null, prompt, isDefault };
    toc.push(item);
    this.saveToc(toc);
    return item;
  }

  updateTocItem(id: string, fields: Partial<BrdTemplateItem>) {
    const toc = this.getToc();
    const idx = toc.findIndex(t => t.id === id);
    if (idx === -1) return null;
    toc[idx] = { ...toc[idx], ...fields };
    this.saveToc(toc);
    return toc[idx];
  }

  deleteTocItem(id: string) {
    // deleting an item should also delete children recursively
    let toc = this.getToc();
    const toRemove = new Set<string>();
    const mark = (x: string) => {
      toRemove.add(x);
      toc.filter(t => t.parentId === x).forEach(c => mark(c.id));
    };
    mark(id);
    toc = toc.filter(t => !toRemove.has(t.id));
    this.saveToc(toc);
  }

  importTocJson(json: string) {
    try {
      const arr = JSON.parse(json) as BrdTemplateItem[];
      // minimal validation
      if (!Array.isArray(arr)) throw new Error('Invalid format');
      this.saveToc(arr);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }

  exportTocJson(): string {
    return JSON.stringify(this.getToc(), null, 2);
  }

  // Excel import helper (requires 'xlsx' installed in project)
  // npm i xlsx
  importTocFromExcel(buffer: ArrayBuffer) {
    // parse using xlsx (lazy require so it won't break if lib missing)
    // Note: in Angular you'll have to enable esModuleInterop or use dynamic import
    // Example usage in component: const res = await import('xlsx'); service.importTocFromExcel(buffer);
    // This method returns parsed BrdTemplateItem[] (not saved automatically)
    // Minimal sheet format expected: columns: id (optional), title, parentId (optional), prompt
    // We'll implement a basic parser
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    try {
      const XLSX = require('xlsx');
      const wb = XLSX.read(buffer, { type: 'array' });
      const first = wb.SheetNames[0];
      const sheet = wb.Sheets[first];
      const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as any[];
      const parsed: BrdTemplateItem[] = data.map((r, i) => ({
        id: r.id ? String(r.id) : this.generateNextId(r.parentId || null),
        title: r.title || `Untitled ${i + 1}`,
        parentId: r.parentId || null,
        prompt: r.prompt || '',
        isDefault: !!r.isDefault
      }));
      return parsed;
    } catch (error) {
      console.error('Excel import requires xlsx library. Run: npm i xlsx');
      throw error;
    }
  }

  // ---------- Users ----------
  getUsers(): any[] {
    try {
      return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  saveUsers(users: any[]) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  }

  addUser(u: any) {
    const users = this.getUsers();
    users.push(u);
    this.saveUsers(users);
  }

  updateUser(id: any, fields: Partial<any>) {
    const users = this.getUsers();
    const i = users.findIndex((x: any) => x.id === id);
    if (i === -1) return null;
    users[i] = { ...users[i], ...fields };
    this.saveUsers(users);
    return users[i];
  }

  deleteUser(id: any) {
    const users = this.getUsers().filter(u => u.id !== id);
    this.saveUsers(users);
  }
}