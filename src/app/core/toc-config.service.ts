import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { TocStructure, TocParent, TocChild, PromptData } from './config-models';

@Injectable({ providedIn: 'root' })
export class TocConfigService {
  private tocStructure: TocStructure = { parents: [] };
  private promptsData: PromptData = {};
  
  private tocSubject = new BehaviorSubject<TocStructure>({ parents: [] });
  private promptsSubject = new BehaviorSubject<PromptData>({});
  
  public toc$ = this.tocSubject.asObservable();
  public prompts$ = this.promptsSubject.asObservable();

  constructor() {
    this.loadData();
  }

  private loadData() {
    // Load from localStorage or seed initial data
    const storedToc = localStorage.getItem('app_toc');
    const storedPrompts = localStorage.getItem('app_prompts');

    if (storedToc) {
      try {
        this.tocStructure = JSON.parse(storedToc);
      } catch (e) {
        this.tocStructure = this.getSeedToc();
      }
    } else {
      this.tocStructure = this.getSeedToc();
    }

    if (storedPrompts) {
      try {
        this.promptsData = JSON.parse(storedPrompts);
      } catch (e) {
        this.promptsData = this.getSeedPrompts();
      }
    } else {
      this.promptsData = this.getSeedPrompts();
    }

    this.tocSubject.next(this.tocStructure);
    this.promptsSubject.next(this.promptsData);
  }

  private getSeedToc(): TocStructure {
    return {
      parents: [
        {
          id: 'introduction',
          label: '1. INTRODUCTION',
          locked: false,
          children: [
            { id: 'scope', label: '1.1 Scope of the Project', locked: false },
            { id: 'purpose', label: '1.2 Purpose', locked: false },
            { id: 'stakeholders', label: '1.3 Stakeholders', locked: false },
            { id: 'overview', label: '1.4 Overview', locked: false },
            { id: 'as_is_process', label: '1.5 AS-IS Process', locked: false },
            { id: 'to_be_process', label: '1.6 TO-BE Process', locked: false },
            { id: 'constraints', label: '1.7 Constraints to be Overcome', locked: false },
            { id: 'abbrev_defs', label: '1.8 Abbreviations & Definitions', locked: false }
          ]
        },
        {
          id: 'requirements',
          label: '2. REQUIREMENTS',
          locked: false,
          children: [
            { id: 'hl_flow', label: '2.1 High Level System Flow', locked: false },
            { id: 'functional_reqs', label: '2.2 Functional Requirements', locked: false }
          ]
        }
      ]
    };
  }

  private getSeedPrompts(): PromptData {
    return {
      introduction: {
        locked: false,
        content: "Read the provided content and generate a well-structured 'Introduction' section for the Business Requirements Document. Include background, context, and the business need driving this project."
      },
      scope: {
        locked: false,
        content: "Read the provided content and generate 'Scope of the Project' clearly defining what is included and excluded from the project boundaries."
      },
      purpose: {
        locked: false,
        content: "Read the provided content and generate 'Purpose' as bullet points explaining the primary objectives and goals of this automation/project."
      },
      stakeholders: {
        locked: false,
        content: "Generate a structured table with columns: Stakeholder, Role/Function, Access Screens, Responsibilities. Include all relevant parties involved in or affected by the project."
      },
      overview: {
        locked: false,
        content: "Create a clear summary of components, phases, milestones, and deliverables. Provide a high-level view of the solution architecture and implementation approach."
      },
      as_is_process: {
        locked: false,
        content: "Explain the current workflow, challenges, and problems being addressed. Detail pain points, inefficiencies, and manual processes that need improvement."
      },
      to_be_process: {
        locked: false,
        content: "Compare current state vs future state; highlight improvements, automation benefits, efficiency gains, and how the solution addresses identified problems."
      },
      constraints: {
        locked: false,
        content: "Identify constraints (technical, operational, financial, human resources) with proposed mitigations. Include dependencies, limitations, and risk factors."
      },
      abbrev_defs: {
        locked: false,
        content: "Create a two-column table: Abbreviation/Term | Definition. Include all context-specific acronyms, technical terms, and domain-specific terminology used in the document."
      },
      hl_flow: {
        locked: false,
        content: "Describe the High Level System Flow with a narrative or diagram description showing how data and processes move through the system from start to finish."
      },
      functional_reqs: {
        locked: false,
        content: "List functional requirements with IDs, descriptions, and acceptance criteria. Each requirement should be specific, measurable, and testable."
      }
    };
  }

  getTocStructure(): TocStructure {
    return JSON.parse(JSON.stringify(this.tocStructure));
  }

  getPrompts(): PromptData {
    return JSON.parse(JSON.stringify(this.promptsData));
  }

  getPromptById(id: string): { locked: boolean; content: string } | null {
    return this.promptsData[id] || null;
  }

  getAllParents(): TocParent[] {
    return this.tocStructure.parents;
  }

  addChild(parentId: string, title: string, prompt: string): void {
    const parent = this.tocStructure.parents.find(p => p.id === parentId);
    if (!parent) return;

    const newId = this.generateId(title);
    const newChild: TocChild = {
      id: newId,
      label: `${parent.children.length + 1}. ${title}`,
      locked: false
    };

    parent.children.push(newChild);
    this.promptsData[newId] = {
      locked: false,
      content: prompt
    };

    this.saveToc();
    this.savePrompts();
  }

  updatePrompt(id: string, content: string): void {
    if (this.promptsData[id] && !this.promptsData[id].locked) {
      this.promptsData[id].content = content;
      this.savePrompts();
    }
  }

  deleteChild(parentId: string, childId: string): void {
    const parent = this.tocStructure.parents.find(p => p.id === parentId);
    if (!parent) return;

    const child = parent.children.find(c => c.id === childId);
    if (child && !child.locked) {
      parent.children = parent.children.filter(c => c.id !== childId);
      delete this.promptsData[childId];
      this.saveToc();
      this.savePrompts();
    }
  }

  private generateId(title: string): string {
    return title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') + '_' + Date.now();
  }

  private saveToc(): void {
    localStorage.setItem('app_toc', JSON.stringify(this.tocStructure));
    this.tocSubject.next(this.tocStructure);
  }

  private savePrompts(): void {
    localStorage.setItem('app_prompts', JSON.stringify(this.promptsData));
    this.promptsSubject.next(this.promptsData);
  }
}
