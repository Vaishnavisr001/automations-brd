// settings.service.ts
// Provides CRUD, auto-numbering, persistence, import/export for BRD template and user management.

import { Injectable } from '@angular/core';
import { BrdTemplateItem, DEFAULT_BRD_TEMPLATE, BrdPrompt } from '../data/brd-template.data';
import { BrdInstruction, DEFAULT_BRD_INSTRUCTIONS } from '../data/brd-instructions.data';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private TOC_KEY = 'app_brd_toc_v1';
  private USERS_KEY = 'app_brd_users_v1';
  private INSTRUCTION_KEY = 'app_brd_instructions_v1';

  constructor() {
    // initialize if missing
    if (!localStorage.getItem(this.TOC_KEY)) {
      localStorage.setItem(this.TOC_KEY, JSON.stringify(DEFAULT_BRD_TEMPLATE));
    } else {
      // Migrate existing data if needed
      this.migrateExistingData();
    }
    
    if (!localStorage.getItem(this.USERS_KEY)) {
      localStorage.setItem(this.USERS_KEY, JSON.stringify([]));
    }
    
    if (!localStorage.getItem(this.INSTRUCTION_KEY)) {
      localStorage.setItem(this.INSTRUCTION_KEY, JSON.stringify(DEFAULT_BRD_INSTRUCTIONS));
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
    const defaultPrompt: BrdPrompt = {
      id: `p_${Date.now()}`,
      title: 'Default Prompt',
      content: prompt,
      isDefault: true
    };
    const item: BrdTemplateItem = { 
      id, 
      title, 
      parentId: parentId ?? null, 
      prompts: [defaultPrompt], 
      isDefault,
      locked: false 
    };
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
      const parsed: BrdTemplateItem[] = data.map((r, i) => {
        const defaultPrompt: BrdPrompt = {
          id: `p_excel_${i}_${Date.now()}`,
          title: 'Default Prompt',
          content: r.prompt || '',
          isDefault: true
        };
        return {
          id: r.id ? String(r.id) : this.generateNextId(r.parentId || null),
          title: r.title || `Untitled ${i + 1}`,
          parentId: r.parentId || null,
          prompts: [defaultPrompt],
          isDefault: !!r.isDefault,
          locked: false
        };
      });
      return parsed;
    } catch (error) {
      console.error('Excel import requires xlsx library. Run: npm i xlsx');
      throw error;
    }
  }

  // ---------- Users ----------
  initializeDefaultUsers(): void {
    const existingUsers = this.getUsers();
    if (existingUsers.length === 0) {
      const defaultUsers = [
        {
          id: 'u1',
          name: 'Vaishnavi SR',
          email: 'vaishnavi@ust.com',
          role: 'Maker',
          designation: 'BA',
          status: 'Active',
          initials: 'VS',
          createdAt: new Date()
        },
        {
          id: 'u2',
          name: 'John Checker',
          email: 'john.checker@ust.com',
          role: 'Checker',
          designation: 'QA',
          status: 'Active',
          initials: 'JC',
          createdAt: new Date()
        },
        {
          id: 'u3',
          name: 'Admin User',
          email: 'admin@ust.com',
          role: 'Admin',
          designation: 'Manager',
          status: 'Active',
          initials: 'AU',
          createdAt: new Date()
        }
      ];
      this.saveUsers(defaultUsers);
    }
  }

  getUsers(): any[] {
    try {
      const users = JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
      // Initialize default users if empty
      if (users.length === 0) {
        this.initializeDefaultUsers();
        return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
      }
      return users;
    } catch {
      this.initializeDefaultUsers();
      return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    }
  }

  saveUsers(users: any[]) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  }

  addUser(userData: any) {
    const users = this.getUsers();
    const newUser = {
      ...userData,
      id: this.generateUserId(),
      initials: this.generateInitials(userData.name),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    users.push(newUser);
    this.saveUsers(users);
    return newUser;
  }

  updateUser(id: any, fields: Partial<any>) {
    const users = this.getUsers();
    const i = users.findIndex((x: any) => x.id === id);
    if (i === -1) return null;
    const updatedUser = {
      ...users[i],
      ...fields,
      id, // Ensure ID doesn't change
      updatedAt: new Date(),
      initials: fields['name'] ? this.generateInitials(fields['name']) : users[i].initials
    };
    users[i] = updatedUser;
    this.saveUsers(users);
    return users[i];
  }

  deleteUser(id: any): { success: boolean; message: string } {
    // Mock validation: Check if user is assigned to active project
    if (this.isUserAssignedToActiveProject(id)) {
      return {
        success: false,
        message: 'Cannot delete user: User is assigned to an active project'
      };
    }

    const users = this.getUsers();
    const userIndex = users.findIndex(u => u.id === id);
    
    if (userIndex === -1) {
      return {
        success: false,
        message: 'User not found'
      };
    }

    const filteredUsers = users.filter(u => u.id !== id);
    this.saveUsers(filteredUsers);
    
    return {
      success: true,
      message: 'User deleted successfully'
    };
  }

  // Additional user management methods
  searchUsers(searchTerm: string): any[] {
    const users = this.getUsers();
    const term = searchTerm.toLowerCase().trim();
    
    if (!term) {
      return users;
    }

    return users.filter((user: any) => 
      user.name.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      (user.designation && user.designation.toLowerCase().includes(term))
    );
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isUserAssignedToActiveProject(userId: string): boolean {
    // Mock logic: return true for user 'u1' to demonstrate validation
    return userId === 'u1';
  }

  private generateUserId(): string {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 8);
    return `u_${timestamp}_${randomStr}`;
  }

  private generateInitials(name: string): string {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }

  // ---------- BRD Instructions ----------
  getInstructions(): BrdInstruction {
    try {
      const stored = localStorage.getItem(this.INSTRUCTION_KEY);
      return stored ? JSON.parse(stored) : { ...DEFAULT_BRD_INSTRUCTIONS };
    } catch {
      return { ...DEFAULT_BRD_INSTRUCTIONS };
    }
  }

  saveInstructions(instructions: BrdInstruction): void {
    localStorage.setItem(this.INSTRUCTION_KEY, JSON.stringify(instructions));
  }

  resetInstructions(): void {
    localStorage.setItem(this.INSTRUCTION_KEY, JSON.stringify(DEFAULT_BRD_INSTRUCTIONS));
  }

  // ---------- Prompts Management ----------
  addPrompt(sectionId: string, prompt: Omit<BrdPrompt, 'id'>): BrdPrompt | null {
    const toc = this.getToc();
    const section = toc.find(s => s.id === sectionId);
    if (!section) return null;

    const newPrompt: BrdPrompt = {
      ...prompt,
      id: `p_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
    };

    section.prompts.push(newPrompt);
    this.saveToc(toc);
    return newPrompt;
  }

  updatePrompt(sectionId: string, promptId: string, updates: Partial<BrdPrompt>): BrdPrompt | null {
    const toc = this.getToc();
    const section = toc.find(s => s.id === sectionId);
    if (!section) return null;

    const promptIndex = section.prompts.findIndex(p => p.id === promptId);
    if (promptIndex === -1) return null;

    section.prompts[promptIndex] = { ...section.prompts[promptIndex], ...updates };
    this.saveToc(toc);
    return section.prompts[promptIndex];
  }

  deletePrompt(sectionId: string, promptId: string): boolean {
    const toc = this.getToc();
    const section = toc.find(s => s.id === sectionId);
    if (!section) return false;

    const initialLength = section.prompts.length;
    section.prompts = section.prompts.filter(p => p.id !== promptId);
    
    // Ensure at least one prompt remains
    if (section.prompts.length === 0 && initialLength > 0) {
      section.prompts.push({
        id: `p_default_${Date.now()}`,
        title: 'Default Prompt',
        content: 'Please provide content for this section.',
        isDefault: true
      });
    }

    this.saveToc(toc);
    return section.prompts.length < initialLength;
  }

  getSectionPrompts(sectionId: string): BrdPrompt[] {
    const toc = this.getToc();
    const section = toc.find(s => s.id === sectionId);
    return section?.prompts || [];
  }

  getDefaultPrompt(sectionId: string): BrdPrompt | null {
    const prompts = this.getSectionPrompts(sectionId);
    return prompts.find(p => p.isDefault) || prompts[0] || null;
  }

  setDefaultPrompt(sectionId: string, promptId: string): boolean {
    const toc = this.getToc();
    const section = toc.find(s => s.id === sectionId);
    if (!section) return false;

    const targetPrompt = section.prompts.find(p => p.id === promptId);
    if (!targetPrompt) return false;

    // Reset all prompts to non-default
    section.prompts.forEach(p => p.isDefault = false);
    // Set target as default
    targetPrompt.isDefault = true;

    this.saveToc(toc);
    return true;
  }

  // ---------- Data Migration ----------
  private migrateExistingData(): void {
    try {
      const storedData = localStorage.getItem(this.TOC_KEY);
      if (!storedData) return;

      const data = JSON.parse(storedData) as any[];
      
      // Check if migration is needed (old format has 'prompt' field, new format has 'prompts' array)
      const needsMigration = data.some(item => 
        item.hasOwnProperty('prompt') && !item.hasOwnProperty('prompts')
      );

      if (needsMigration) {
        console.log('Migrating BRD template data to new format...');
        
        const migratedData: BrdTemplateItem[] = data.map((item, index) => {
          const defaultPrompt: BrdPrompt = {
            id: `p_migrated_${index}_${Date.now()}`,
            title: 'Default Prompt',
            content: item.prompt || 'Please provide content for this section.',
            isDefault: true
          };

          return {
            id: item.id,
            title: item.title,
            parentId: item.parentId,
            prompts: [defaultPrompt],
            isDefault: item.isDefault || false,
            locked: false
          };
        });

        // Save migrated data
        localStorage.setItem(this.TOC_KEY, JSON.stringify(migratedData));
        console.log('Migration completed successfully');
      }
    } catch (error) {
      console.error('Error during data migration:', error);
      // Fallback to default template if migration fails
      localStorage.setItem(this.TOC_KEY, JSON.stringify(DEFAULT_BRD_TEMPLATE));
    }
  }
}