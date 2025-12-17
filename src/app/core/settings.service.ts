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
        parentId: item.parentId ?? null,
        prompt: Array.isArray(item.prompts) && item.prompts.length > 0 ? item.prompts[0].content : ''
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

  updateTocItem(id: string, fields: Partial<TocItem>): TocItem | null;
  updateTocItem(item: TocItem): void;
  updateTocItem(idOrItem: string | TocItem, fields?: Partial<TocItem>): TocItem | null | void {
    if (typeof idOrItem === 'string') {
      // Legacy method signature
      const toc = this.getToc();
      const i = toc.findIndex(t => t.id === idOrItem);
      if (i === -1) return null;
      toc[i] = { ...toc[i], ...fields };
      this.saveToc(toc);
      return toc[i];
    } else {
      // New method signature - update entire item
      const toc = this.getToc();
      const i = toc.findIndex(t => t.id === idOrItem.id);
      if (i !== -1) {
        toc[i] = idOrItem;
        this.saveToc(toc);
      }
    }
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

  addUser(userData: Partial<User>) {
    const users = this.getUsers();
    const newUser: User = {
      id: Date.now().toString(), // Generate unique string ID
      name: userData.name || '',
      email: userData.email || '',
      role: userData.role || 'Maker',
      designation: userData.designation || '',
      status: userData.status || 'Active',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    users.push(newUser);
    this.saveUsers(users);
    return newUser;
  }

  updateUser(id: string, fields: Partial<User>) {
    const users = this.getUsers();
    const idx = users.findIndex(x => x.id === id);
    if (idx === -1) return null;
    users[idx] = { 
      ...users[idx], 
      ...fields,
      updatedAt: new Date()
    };
    this.saveUsers(users);
    return users[idx];
  }

  deleteUser(id: string) {
    // Check if user has any project assignments
    // This is a placeholder - implement actual project assignment check
    const users = this.getUsers();
    const user = users.find(u => u.id === id);
    
    if (!user) {
      return { success: false, message: 'User not found' };
    }
    
    // TODO: Add actual project assignment validation here
    // For now, just check if user is an Admin (as an example restriction)
    if (user.role === 'Admin' && users.filter(u => u.role === 'Admin').length === 1) {
      return { 
        success: false, 
        message: 'Cannot delete the last Admin user' 
      };
    }
    
    const filteredUsers = users.filter(u => u.id !== id);
    this.saveUsers(filteredUsers);
    return { 
      success: true, 
      message: 'User deleted successfully' 
    };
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

  // Additional User Management Methods
  searchUsers(searchTerm: string): User[] {
    const users = this.getUsers();
    if (!searchTerm.trim()) {
      return users;
    }
    
    const term = searchTerm.toLowerCase();
    return users.filter(user => 
      user.name.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      user.role.toLowerCase().includes(term) ||
      (user.designation && user.designation.toLowerCase().includes(term))
    );
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}