import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';

export interface TocItem {
  id: string;
  title: string;
  parentId: string | null;
  prompt: string;
  default: boolean;
}

@Injectable({ providedIn: 'root' })
export class BrdTemplateService {
  
  private toc$ = new BehaviorSubject<TocItem[]>([]);
  private defaultPrompts: { [key: string]: string } = {};

  constructor(private http: HttpClient) {}

  async loadTemplate() {
    try {
      console.log('BrdTemplateService: Starting to load template...');
      
      // Check if we have stored custom changes first
      const local = localStorage.getItem("custom_brd_template");
      if (local) {
        console.log('BrdTemplateService: Found local storage data');
        const localData = JSON.parse(local);
        this.toc$.next(localData);
        console.log('BrdTemplateService: Using local storage data:', localData);
        return;
      }

      // Load default template from assets
      const data = await firstValueFrom(
        this.http.get<TocItem[]>('/assets/brd-template.json')
      );
      console.log('BrdTemplateService: Template data loaded from assets:', data);
      
      if (data && data.length > 0) {
        this.toc$.next(data);
        console.log('BrdTemplateService: Set TOC from assets');
      } else {
        console.warn('BrdTemplateService: No data in template file, using fallback');
        this.loadFallbackData();
      }

      // Load default prompts (optional, don't let it fail the main loading)
      try {
        const prompts = await firstValueFrom(
          this.http.get<{ [key: string]: string }>('/assets/default-prompts.json')
        );
        this.defaultPrompts = prompts || {};
        console.log('BrdTemplateService: Default prompts loaded:', Object.keys(this.defaultPrompts).length);
      } catch (promptError) {
        console.warn('Default prompts loading failed:', promptError);
        this.defaultPrompts = {};
      }
      
      console.log('BrdTemplateService: Final TOC:', this.toc$.value);
    } catch (error) {
      console.error('Error loading template from assets:', error);
      console.log('BrdTemplateService: Loading fallback data');
      this.loadFallbackData();
    }
  }

  private loadFallbackData() {
    const fallbackData: TocItem[] = [
      {
        id: "1",
        title: "INTRODUCTION",
        parentId: null,
        prompt: "Write an introduction section for the BRD document.",
        default: true
      },
      {
        id: "1.1",
        title: "SCOPE OF THE PROJECT",
        parentId: "1",
        prompt: "Define the scope of the project including what is included and excluded.",
        default: true
      },
      {
        id: "1.2",
        title: "Purpose",
        parentId: "1",
        prompt: "Explain the purpose of this business requirements document.",
        default: true
      },
      {
        id: "1.3",
        title: "Stakeholders",
        parentId: "1",
        prompt: "List and describe all stakeholders involved in this project.",
        default: true
      },
      {
        id: "1.4",
        title: "Overview",
        parentId: "1",
        prompt: "Provide a high-level overview of the project.",
        default: true
      },
      {
        id: "1.5",
        title: "AS IS Process",
        parentId: "1",
        prompt: "Document the current state of processes and systems.",
        default: true
      },
      {
        id: "1.6",
        title: "TO BE Process",
        parentId: "1",
        prompt: "Describe the desired future state after implementation.",
        default: true
      },
      {
        id: "1.7",
        title: "Constraints to be Overcome",
        parentId: "1",
        prompt: "Identify constraints and challenges that need to be addressed.",
        default: true
      },
      {
        id: "1.8",
        title: "ABBREVIATIONS AND DEFINITIONS",
        parentId: "1",
        prompt: "Provide a glossary of terms and abbreviations.",
        default: true
      },
      {
        id: "2",
        title: "Requirements",
        parentId: null,
        prompt: "Detail the comprehensive requirements for this project.",
        default: true
      },
      {
        id: "2.1",
        title: "High Level System Flow",
        parentId: "2",
        prompt: "Document the high-level system flow and major processes.",
        default: true
      },
      {
        id: "2.2",
        title: "Functional Requirements",
        parentId: "2",
        prompt: "List all functional requirements that the system must satisfy.",
        default: true
      }
    ];
    
    this.toc$.next(fallbackData);
    console.log('BrdTemplateService: Fallback data loaded:', fallbackData);
  }

  getToc() {
    return this.toc$.value;
  }

  saveToc(items: TocItem[]) {
    this.toc$.next(items);
    localStorage.setItem("custom_brd_template", JSON.stringify(items));
  }

  addSection(section: TocItem) {
    const list = this.getToc();
    list.push(section);
    this.saveToc(list);
  }

  deleteSection(id: string) {
    const list = this.getToc().filter(s => s.id !== id && s.parentId !== id);
    this.saveToc(list);
  }

  updateSection(id: string, fields: Partial<TocItem>) {
    const list = this.getToc().map(s => s.id === id ? { ...s, ...fields } : s);
    this.saveToc(list);
  }

  resetToDefault() {
    localStorage.removeItem("custom_brd_template");
    this.loadTemplate();
  }

  getDefaultPrompt(sectionId: string): string {
    return this.defaultPrompts[sectionId] || 'Please provide content for this section based on the project requirements and context.';
  }

  loadDefaultPrompt(sectionId: string): void {
    const defaultPrompt = this.getDefaultPrompt(sectionId);
    // This method can be used to load a default prompt for editing
  }
}