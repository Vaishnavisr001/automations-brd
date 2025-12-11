import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrdTemplateService, TocItem } from '../../core/brd-template.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html'
})
export class SettingsComponent {

  activeTab: 'users' | 'template' = 'template';

  toc: TocItem[] = [];
  filteredToc: TocItem[] = [];

  // form model
  parentId: string = '';
  title = '';
  prompt = '';

  // edit mode
  editingId: string | null = null;

  constructor(private brd: BrdTemplateService) {}

  async ngOnInit() {
    await this.brd.loadTemplate();
    this.refresh();
  }

  refresh() {
    this.toc = this.brd.getToc();
    this.filteredToc = this.toc.filter(t => !t.parentId); // top-level view
  }

  getChildren(parentId: string) {
    return this.toc.filter(t => t.parentId === parentId);
  }

  edit(item: TocItem) {
    this.editingId = item.id;
    this.parentId = item.parentId || '';
    this.title = item.title;
    this.prompt = item.prompt;
  }

  delete(item: TocItem) {
    if (!confirm("Delete this section?")) return;
    this.brd.deleteSection(item.id);
    this.refresh();
  }

  save() {
    if (this.editingId) {
      this.brd.updateSection(this.editingId, {
        title: this.title,
        prompt: this.prompt,
        parentId: this.parentId || null
      });
    } else {
      const newId = this.generateNewId(this.parentId);
      const newSection: TocItem = {
        id: newId,
        title: this.title,
        parentId: this.parentId || null,
        prompt: this.prompt,
        default: false
      };
      this.brd.addSection(newSection);
    }

    this.reset();
    this.refresh();
  }

  reset() {
    this.editingId = null;
    this.parentId = '';
    this.title = '';
    this.prompt = '';
  }

  generateNewId(parentId: string | null): string {
    // parent 1 → children 1.1, 1.2
    if (!parentId) {
      const top = this.toc.filter(t => t.parentId === null);
      const nums = top.map(t => Number(t.id)).sort((a, b) => a - b);
      const next = nums.length ? nums[nums.length - 1] + 1 : 1;
      return String(next);
    } else {
      const children = this.toc.filter(t => t.parentId === parentId);
      const decimals = children.map(t => Number(t.id.split('.')[1])).sort((a, b) => a - b);
      const next = decimals.length ? decimals[decimals.length - 1] + 1 : 1;
      return parentId + "." + next;
    }
  }

  get tree() {
    const map = new Map<string, any>();
    this.toc.forEach(item => {
      map.set(item.id, { ...item, children: [] });
    });

    const roots: any[] = [];
    map.forEach(item => {
      if (!item.parentId) {
        roots.push(item);
      } else {
        const parent = map.get(item.parentId);
        if (parent) {
          parent.children.push(item);
        } else {
          roots.push(item); // orphaned items become roots
        }
      }
    });

    // Sort by ID
    roots.sort((a, b) => this.compareIds(a.id, b.id));
    roots.forEach(root => {
      root.children.sort((a: any, b: any) => this.compareIds(a.id, b.id));
    });

    return roots;
  }

  get availableParents() {
    return this.toc.filter(item => !item.parentId);
  }

  compareIds(a: string, b: string): number {
    const aParts = a.split('.').map(x => parseInt(x, 10));
    const bParts = b.split('.').map(x => parseInt(x, 10));
    
    for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
      const aVal = aParts[i] || 0;
      const bVal = bParts[i] || 0;
      if (aVal !== bVal) return aVal - bVal;
    }
    return 0;
  }
}