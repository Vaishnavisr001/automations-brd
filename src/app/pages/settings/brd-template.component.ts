import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CdkDragDrop, moveItemInArray, DragDropModule } from '@angular/cdk/drag-drop';
import { SettingsService } from '../../services/settings.service';
import { BrdTemplateItem, BrdPrompt } from '../../data/brd-template.data';
import { BrdInstruction } from '../../data/brd-instructions.data';

interface ExtendedBrdTemplateItem extends BrdTemplateItem {
  level?: number;
  number?: string;
}

@Component({
  selector: 'app-brd-template',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  template: `
    <!-- BRD Template Content - No duplicated sidebar/header -->
    <div class="brd-template-container">
      <!-- Tab Navigation -->
      <div class="tab-navigation">
        <button 
          class="tab-button" 
          [class.active]="activeTab === 'template'"
          (click)="switchTab('template')">
          📋 Template Structure
        </button>
        <button 
          class="tab-button" 
          [class.active]="activeTab === 'instructions'"
          (click)="switchTab('instructions')">
          📝 BRD Instructions
        </button>
      </div>

      <!-- Template Tab Content -->
      <div class="tab-content" *ngIf="activeTab === 'template'">
        <!-- Split Layout -->
        <div class="split-layout">
        <!-- LEFT: Table of Contents Panel -->
        <div class="toc-panel">
          <div class="toc-header">
            <h3 class="toc-title">📋 Table of Contents</h3>
            <div class="toc-actions">
              <button class="btn-primary btn-add-section" (click)="addRootSection()">
                <span class="btn-icon">+</span>
                Add Section
              </button>
            </div>
          </div>
          
          <div class="toc-divider"></div>
          
          <div class="toc-list-container">
            <div class="toc-list" 
                 cdkDropList 
                 (cdkDropListDropped)="onTocItemDrop($event)">
              
              <div *ngFor="let item of tocItems; let i = index" 
                   class="toc-list-item"
                   cdkDrag
                   [cdkDragData]="item">
                
                <div class="toc-entry" 
                     [class.toc-entry--active]="selectedItem?.id === item.id"
                     [class.toc-entry--main]="(item.level || 1) === 1"
                     [class.toc-entry--sub]="(item.level || 1) > 1"
                     (click)="selectItem(item)">
                  
                  <!-- Indent for subsections - supports unlimited nesting levels -->
                  <div class="toc-indent" 
                       *ngIf="(item.level || 1) > 1"
                       [style.width.px]="((item.level || 1) - 1) * 24">
                    <!-- Visual nesting indicators -->
                    <div class="nesting-indicators" 
                         *ngFor="let level of getNestingLevels(item.level || 1)"
                         class="nesting-line"
                         [style.left.px]="level * 24">
                    </div>
                  </div>
                  
                  <!-- Section Number -->
                  <div class="toc-number">
                    {{item.number || item.id}}
                  </div>
                  
                  <!-- Section Title -->
                  <div class="toc-text">
                    <span *ngIf="renamingItem?.id !== item.id" 
                          class="toc-title-text"
                          (dblclick)="startRename(item); $event.stopPropagation()"
                          title="Double-click to rename">
                      {{item.title}}
                    </span>
                    
                    <input *ngIf="renamingItem?.id === item.id"
                           type="text"
                           class="toc-rename-input"
                           [(ngModel)]="renameValue"
                           (keydown)="onRenameKeyPress($event)"
                           (blur)="saveRename()"
                           (click)="$event.stopPropagation()"
                           #renameInput>
                  </div>
                  
                  <!-- Actions Menu -->
                  <div class="toc-actions-menu">
                    <button class="toc-action-btn toc-btn--edit" 
                            (click)="startRename(item); $event.stopPropagation()"
                            title="Rename Section">
                      ✏️
                    </button>
                    <!-- Add subsection button - now available for ALL sections -->
                    <button class="toc-action-btn toc-btn--add" 
                            (click)="addSubsectionToParent(item); $event.stopPropagation()"
                            title="Add Subsection under {{item.title}}">
                      <span class="add-icon">+</span>
                    </button>
                    <button class="toc-action-btn toc-btn--delete" 
                            (click)="deleteSection(item); $event.stopPropagation()"
                            title="Delete Section">
                      ×
                    </button>
                  </div>
                </div>
                
                <!-- Drag Preview -->
                <div *cdkDragPreview class="toc-drag-preview">
                  <span class="preview-number">{{item.number || item.id}}</span>
                  <span class="preview-title">{{item.title}}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT: Section Editor -->
        <div class="editor-panel">
          <div class="editor-header">
            <h3>✏️ Section Editor</h3>
          </div>

          <div class="editor-content" *ngIf="selectedItem">
            <form class="section-form" (ngSubmit)="saveSection()">
              <!-- Parent Section -->
              <div class="form-group">
                <label>Parent Section</label>
                <select [(ngModel)]="editForm.parentId" name="parentId" class="form-control">
                  <option value="">-- Main Section (No Parent) --</option>
                  <optgroup label="Main Sections" *ngIf="getMainSectionsForParent().length > 0">
                    <option *ngFor="let parent of getMainSectionsForParent()" [value]="parent.id">
                      {{parent.number || parent.id}} {{parent.title}}
                    </option>
                  </optgroup>
                </select>
                <small class="form-hint">
                  Select a main section to create a subsection, or leave empty for a new main section.
                </small>
              </div>

              <!-- Section Title -->
              <div class="form-group">
                <label>Section Title</label>
                <input 
                  type="text" 
                  [(ngModel)]="editForm.title" 
                  name="title"
                  class="form-control"
                  placeholder="Enter section title"
                  required>
              </div>

              <!-- AI Prompts Section -->
              <div class="form-group">
                <div class="prompts-header">
                  <h4>AI Prompts</h4>
                  <button type="button" class="btn-secondary" (click)="openAddPrompt()">
                    + Add Prompt
                  </button>
                </div>
                
                <div class="prompts-list" *ngIf="selectedItem.prompts && selectedItem.prompts.length > 0">
                  <div *ngFor="let prompt of selectedItem.prompts" 
                       class="prompt-card"
                       [class.selected]="selectedPrompt?.id === prompt.id"
                       (click)="selectPrompt(prompt)">
                    <div class="prompt-header">
                      <strong>{{ prompt.title }}</strong>
                      <span class="default-badge" *ngIf="prompt.isDefault">Default</span>
                      <div class="prompt-actions">
                        <button class="btn-sm" (click)="editPrompt(prompt); $event.stopPropagation()">Edit</button>
                        <button class="btn-sm btn-danger" (click)="deletePrompt(prompt); $event.stopPropagation()">Delete</button>
                        <button *ngIf="!prompt.isDefault" class="btn-sm btn-primary" (click)="setDefaultPrompt(prompt); $event.stopPropagation()">Set Default</button>
                      </div>
                    </div>
                    <div class="prompt-content">{{ prompt.content | slice:0:150 }}{{ prompt.content.length > 150 ? '...' : '' }}</div>
                  </div>
                </div>

                <div class="no-prompts" *ngIf="!selectedItem.prompts || selectedItem.prompts.length === 0">
                  <p>No prompts available. Click "Add Prompt" to create one.</p>
                </div>
              </div>

              <!-- Actions -->
              <div class="form-actions">
                <button type="button" class="btn-secondary" (click)="cancelEdit()">
                  Cancel
                </button>
                <button type="submit" class="btn-primary">
                  Save Section
                </button>
              </div>
            </form>
          </div>

          <!-- No Selection State -->
          <div class="no-selection" *ngIf="!selectedItem">
            <div class="placeholder">
              <h4>No Section Selected</h4>
              <p>Select a section from the left panel to edit, or create a new one.</p>
            </div>
          </div>
        </div>
      </div>
      </div>

      <!-- Instructions Tab Content -->
      <div class="tab-content" *ngIf="activeTab === 'instructions'">
        <div class="panel">
          <div class="panel-header">
            <h3 class="panel-title">📝 BRD Instructions Configuration</h3>
            <button class="btn btn-primary" (click)="openInstructionsModal()" type="button">
              Edit Instructions
            </button>
          </div>
          
          <div class="style-grid">
            <div class="style-item">
              <label class="style-label">Font Family</label>
              <div class="style-value">{{ instructions.fontFamily }}</div>
            </div>
            
            <div class="style-item">
              <label class="style-label">Font Size</label>
              <div class="style-value">{{ instructions.fontSize }}</div>
            </div>
            
            <div class="style-item">
              <label class="style-label">Heading Style</label>
              <div class="style-value">{{ instructions.headingStyle }}</div>
            </div>
            
            <div class="style-item">
              <label class="style-label">Sub Heading Style</label>
              <div class="style-value">{{ instructions.subHeadingStyle }}</div>
            </div>
            
            <div class="style-item full-width">
              <label class="style-label">Body Style</label>
              <div class="style-value">{{ instructions.bodyStyle }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    
    <!-- Add Prompt Modal -->
    <div *ngIf="showPromptModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h4>{{ selectedPrompt ? 'Edit' : 'Add' }} Prompt</h4>
          <button class="close-btn" (click)="closeModal()">×</button>
        </div>
        
        <form class="modal-form" (ngSubmit)="savePrompt()">
          <div class="form-group">
            <label>Prompt Title</label>
            <input 
              type="text" 
              [(ngModel)]="promptForm.title" 
              name="promptTitle"
              class="form-control"
              placeholder="Enter prompt title"
              required>
          </div>
          
          <div class="form-group">
            <label>Prompt Content</label>
            <textarea 
              [(ngModel)]="promptForm.content" 
              name="promptContent"
              class="form-control"
              rows="8"
              placeholder="Enter the AI prompt content..."
              required>
            </textarea>
          </div>
          
          <div class="form-group">
            <label class="checkbox-label">
              <input 
                type="checkbox" 
                [(ngModel)]="promptForm.isDefault" 
                name="isDefault">
              Set as default prompt
            </label>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn-primary">{{ selectedPrompt ? 'Update' : 'Add' }} Prompt</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Instructions Modal -->
    <div *ngIf="showInstructionsModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h4>Edit BRD Instructions</h4>
          <button class="close-btn" (click)="closeModal()">×</button>
        </div>
        
        <form class="modal-form" (ngSubmit)="saveInstructions()">
          <div class="form-row">
            <div class="form-group">
              <label>Font Family</label>
              <select 
                [(ngModel)]="instructions.fontFamily" 
                name="fontFamily"
                class="form-control"
                required>
                <option *ngFor="let font of fontFamilies" [value]="font">{{ font }}</option>
              </select>
            </div>
            
            <div class="form-group">
              <label>Default Font Size</label>
              <select 
                [(ngModel)]="instructions.fontSize" 
                name="fontSize"
                class="form-control"
                required>
                <option *ngFor="let size of fontSizes" [value]="size">{{ size }}</option>
              </select>
            </div>
          </div>
          
          <div class="form-group">
            <label>Heading Style</label>
            <div class="style-builder">
              <select class="form-control style-select" [(ngModel)]="headingWeight" name="headingWeight">
                <option *ngFor="let style of fontStyles" [value]="style">{{ style }}</option>
              </select>
              <select class="form-control style-select" [(ngModel)]="headingSize" name="headingSize">
                <option *ngFor="let size of fontSizes" [value]="size">{{ size }}</option>
              </select>
              <select class="form-control style-select" [(ngModel)]="headingColor" name="headingColor">
                <option *ngFor="let color of colors" [value]="color">
                  <span [style.color]="color">{{ color }}</span>
                </option>
              </select>
            </div>
          </div>
          
          <div class="form-group">
            <label>Sub Heading Style</label>
            <div class="style-builder">
              <select class="form-control style-select" [(ngModel)]="subHeadingWeight" name="subHeadingWeight">
                <option *ngFor="let style of fontStyles" [value]="style">{{ style }}</option>
              </select>
              <select class="form-control style-select" [(ngModel)]="subHeadingSize" name="subHeadingSize">
                <option *ngFor="let size of fontSizes" [value]="size">{{ size }}</option>
              </select>
              <select class="form-control style-select" [(ngModel)]="subHeadingColor" name="subHeadingColor">
                <option *ngFor="let color of colors" [value]="color">
                  <span [style.color]="color">{{ color }}</span>
                </option>
              </select>
            </div>
          </div>
          
          <div class="form-group">
            <label>Body Text Style</label>
            <div class="style-builder">
              <select class="form-control style-select" [(ngModel)]="bodyWeight" name="bodyWeight">
                <option *ngFor="let style of fontStyles" [value]="style">{{ style }}</option>
              </select>
              <select class="form-control style-select" [(ngModel)]="bodySize" name="bodySize">
                <option *ngFor="let size of fontSizes" [value]="size">{{ size }}</option>
              </select>
              <select class="form-control style-select" [(ngModel)]="bodyColor" name="bodyColor">
                <option *ngFor="let color of colors" [value]="color">
                  <span [style.color]="color">{{ color }}</span>
                </option>
              </select>
            </div>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn-danger" (click)="resetInstructions()">Reset to Default</button>
            <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn-primary">Save Instructions</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Add Main Section Modal -->
    <div *ngIf="showMainSectionModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h4>Add Main Section</h4>
          <button class="close-btn" (click)="closeModal()">×</button>
        </div>
        
        <form class="modal-form" (ngSubmit)="saveMainSection()">
          <div class="form-group">
            <label>Select Section Type</label>
            <select [(ngModel)]="newSectionForm.selectedTemplate" name="sectionTemplate" class="form-control" required>
              <option value="">-- Select Main Section --</option>
              <option *ngFor="let template of mainSectionTemplates" [value]="template.id">
                {{ template.title }}
              </option>
            </select>
          </div>
          
          <div class="form-group" *ngIf="newSectionForm.selectedTemplate === 'custom'">
            <label>Custom Section Title</label>
            <input 
              type="text" 
              [(ngModel)]="newSectionForm.customTitle" 
              name="customTitle"
              class="form-control"
              placeholder="Enter custom section title"
              required>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn-primary">Add Section</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Add Subsection Modal -->
    <div *ngIf="showSubsectionModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h4>Add Subsection to "{{ selectedMainSectionForSub?.title }}"</h4>
          <button class="close-btn" (click)="closeModal()">×</button>
        </div>
        
        <form class="modal-form" (ngSubmit)="saveSubsection()">
          <div class="form-group">
            <label>Select Subsection Type</label>
            <select [(ngModel)]="newSectionForm.selectedTemplate" name="subsectionTemplate" class="form-control" required>
              <option value="">-- Select Subsection --</option>
              <option *ngFor="let template of getAvailableSubsections()" [value]="template.id">
                {{ template.title }}
              </option>
            </select>
          </div>
          
          <div class="form-group" *ngIf="newSectionForm.selectedTemplate === 'custom'">
            <label>Custom Subsection Title</label>
            <input 
              type="text" 
              [(ngModel)]="newSectionForm.customTitle" 
              name="customTitle"
              class="form-control"
              placeholder="Enter custom subsection title"
              required>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn-primary">Add Subsection</button>
          </div>
        </form>
      </div>
  `,
  styles: [`
    .brd-template-container {
      height: 100%;
      padding: 20px;
    }

    /* Tab Navigation */
    .tab-navigation {
      display: flex;
      border-bottom: 2px solid #e0e0e0;
      margin-bottom: 20px;
    }

    .tab-button {
      background: none;
      border: none;
      padding: 12px 24px;
      font-size: 16px;
      font-weight: 500;
      color: #666;
      cursor: pointer;
      border-bottom: 3px solid transparent;
      transition: all 0.3s ease;
      position: relative;
    }

    .tab-button:hover {
      color: #2196f3;
      background: rgba(33, 150, 243, 0.05);
    }

    .tab-button.active {
      color: #2196f3;
      border-bottom-color: #2196f3;
      background: rgba(33, 150, 243, 0.1);
    }

    .tab-content {
      flex: 1;
    }

    .split-layout {
      display: flex;
      height: calc(100vh - 200px);
      gap: 20px;
    }

    /* LEFT PANEL - Redesigned TOC */
    .toc-panel {
      flex: 0 0 400px;
      min-width: 350px;
      max-width: 500px;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: white;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      display: flex;
      flex-direction: column;
    }

    .toc-header {
      padding: 16px 20px;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8fafc;
      border-radius: 12px 12px 0 0;
    }

    .toc-title {
      margin: 0;
      font-size: 16px;
      color: #1e293b;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-add-section {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 500;
      border-radius: 6px;
      border: none;
      background: #3b82f6;
      color: white;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-add-section:hover {
      background: #2563eb;
      transform: translateY(-1px);
    }

    .btn-icon {
      font-size: 14px;
      font-weight: 600;
    }

    .toc-divider {
      height: 1px;
      background: linear-gradient(90deg, transparent 0%, #e2e8f0 20%, #e2e8f0 80%, transparent 100%);
      margin: 0;
    }

    .toc-list-container {
      flex: 1;
      overflow: hidden;
    }

    .toc-list {
      height: 100%;
      max-height: calc(100vh - 280px);
      overflow-y: auto;
      padding: 12px 0;
    }

    .toc-list-item {
      margin-bottom: 2px;
      position: relative;
    }

    .toc-list-item.cdk-drag {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .toc-list-item.cdk-drag-animating {
      transition: transform 300ms cubic-bezier(0, 0, 0.2, 1);
    }

    .toc-entry {
      display: flex;
      align-items: flex-start;
      padding: 8px 16px;
      cursor: pointer;
      transition: all 0.2s ease;
      border-left: 3px solid transparent;
      position: relative;
      min-height: 40px;
      line-height: 1.5;
    }

    .toc-entry:hover {
      background-color: #f1f5f9;
    }

    .toc-entry--active {
      background-color: #dbeafe;
      border-left-color: #3b82f6;
      color: #1e40af;
    }

    .toc-entry--main {
      font-weight: 600;
      background: linear-gradient(90deg, #fafbff 0%, #f0f4ff 100%);
      border-radius: 0 6px 6px 0;
      margin: 4px 0;
    }

    .toc-entry--sub {
      font-weight: 500;
      color: #64748b;
    }

    /* Different styling for deeper nesting levels */
    .toc-entry[class*="toc-entry--sub"] .toc-number {
      color: #64748b;
      font-weight: 500;
    }

    .toc-entry[class*="toc-entry--sub"] .toc-title-text {
      color: #475569;
    }

    /* Deeper nested items get progressively lighter */
    .toc-list-item:nth-child(n) .toc-entry[style*="width: 48px"] .toc-number,
    .toc-list-item:nth-child(n) .toc-entry[style*="width: 72px"] .toc-number {
      color: #94a3b8;
      font-weight: 400;
    }

    .toc-list-item:nth-child(n) .toc-entry[style*="width: 48px"] .toc-title-text,
    .toc-list-item:nth-child(n) .toc-entry[style*="width: 72px"] .toc-title-text {
      color: #64748b;
      font-size: 13px;
    }

    .toc-indent {
      flex-shrink: 0;
      position: relative;
    }

    .nesting-indicators {
      position: relative;
    }

    .nesting-line {
      position: absolute;
      left: 12px;
      top: 0;
      bottom: 0;
      width: 1px;
      background: #e2e8f0;
    }

    .nesting-line:before {
      content: '';
      position: absolute;
      left: -6px;
      top: 20px;
      width: 12px;
      height: 1px;
      background: #e2e8f0;
    }

    .toc-number {
      flex-shrink: 0;
      width: 48px;
      font-size: 13px;
      font-weight: 600;
      color: #3b82f6;
      text-align: left;
      padding-right: 8px;
    }

    .toc-entry--sub .toc-number {
      color: #64748b;
      font-weight: 500;
    }

    .toc-text {
      flex: 1;
      min-width: 0;
    }

    .toc-title-text {
      font-size: 14px;
      line-height: 1.4;
      word-wrap: break-word;
      white-space: normal;
      display: block;
    }

    .toc-entry--main .toc-title-text {
      font-size: 15px;
      color: #1e293b;
    }

    .toc-rename-input {
      width: 100%;
      border: 2px solid #3b82f6;
      border-radius: 4px;
      padding: 4px 8px;
      font-size: 14px;
      color: #1e293b;
      background: white;
      outline: none;
      font-family: inherit;
    }

    .toc-actions-menu {
      display: flex;
      gap: 2px;
      opacity: 0;
      transition: opacity 0.2s ease;
      flex-shrink: 0;
      align-self: flex-start;
      margin-top: 2px;
    }

    .toc-entry:hover .toc-actions-menu {
      opacity: 1;
    }

    .toc-action-btn {
      width: 24px;
      height: 24px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }

    .toc-btn--edit {
      background: #f1f5f9;
      color: #475569;
    }

    .toc-btn--edit:hover {
      background: #e2e8f0;
      color: #334155;
    }

    .toc-btn--add {
      background: #dbeafe;
      color: #3b82f6;
      font-weight: 600;
      position: relative;
      overflow: hidden;
    }

    .toc-btn--add:hover {
      background: #bfdbfe;
      color: #2563eb;
      transform: scale(1.05);
    }

    .add-icon {
      font-size: 14px;
      font-weight: 700;
      display: inline-block;
      transition: transform 0.2s ease;
    }

    .toc-btn--add:hover .add-icon {
      transform: rotate(90deg);
    }

    .toc-btn--delete {
      background: #fee2e2;
      color: #dc2626;
      font-weight: 600;
    }

    .toc-btn--delete:hover {
      background: #fecaca;
      color: #b91c1c;
    }

    /* Drag Preview Styles */
    .toc-drag-preview {
      padding: 8px 12px;
      background: white;
      border: 2px solid #3b82f6;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: 300px;
    }

    .preview-number {
      font-size: 13px;
      font-weight: 600;
      color: #3b82f6;
    }

    .preview-title {
      font-size: 14px;
      font-weight: 500;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Custom scrollbar for TOC */
    .toc-list::-webkit-scrollbar {
      width: 6px;
    }

    .toc-list::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 3px;
    }

    .toc-list::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 3px;
    }

    .toc-list::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }

    .drag-handle {
      color: #bbb;
      cursor: grab;
      padding: 4px;
      margin-right: 8px;
      font-size: 12px;
      line-height: 1;
      transition: color 0.2s;
      user-select: none;
      flex-shrink: 0 !important; /* Never shrink the drag handle */
      align-self: flex-start; /* Align to top */
      margin-top: 2px; /* Align with text baseline */
    }

    .drag-handle:hover {
      color: #666;
    }

    .drag-handle:active {
      cursor: grabbing;
    }

    .section-number {
      font-weight: 600;
      color: #666;
      min-width: 50px !important;
      font-size: 12px;
      flex-shrink: 0 !important; /* Never shrink the number */
      align-self: flex-start; /* Align to top for multi-line titles */
      margin-top: 2px; /* Slight offset to align with first line of text */
    }

    .section-title {
      flex: 1 !important;
      color: #333;
      font-size: 14px;
      white-space: nowrap !important; /* Keep text on one line */
      overflow: hidden !important; /* Hide overflow */
      text-overflow: ellipsis !important; /* Show ellipsis for very long text */
      line-height: 1.4; /* Readable line spacing */
      cursor: pointer;
      padding: 4px 6px;
      border-radius: 3px;
      transition: background-color 0.2s;
      min-height: 20px; /* Ensure minimum clickable area */
    }

    .section-title:hover {
      background-color: rgba(33, 150, 243, 0.1) !important;
      border-radius: 4px; /* Rounded corners for better UX */
    }

    .section-title:focus {
      outline: 2px solid #2196f3;
      outline-offset: 1px;
      background-color: rgba(33, 150, 243, 0.15);
    }

    .rename-input {
      flex: 1;
      border: 2px solid #2196f3;
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 14px;
      color: #333;
      background: white;
      outline: none;
      font-family: inherit;
    }

    .rename-input:focus {
      box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
    }

    .node-actions {
      display: flex;
      gap: 4px;
      opacity: 0;
      transition: opacity 0.2s;
      flex-shrink: 0 !important; /* Never shrink action buttons */
      align-self: flex-start; /* Align to top */
      margin-top: 1px; /* Fine-tune alignment */
    }

    .toc-node:hover .node-actions {
      opacity: 1;
    }

    /* RIGHT PANEL */
    .editor-panel {
      flex: 1;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      background: white;
    }

    .editor-header {
      padding: 16px;
      border-bottom: 1px solid #e0e0e0;
    }

    .editor-header h3 {
      margin: 0;
      font-size: 16px;
      color: #333;
    }

    .editor-content {
      padding: 20px;
    }

    .section-form .form-group {
      margin-bottom: 20px;
    }

    .section-form label {
      display: block;
      font-weight: 600;
      margin-bottom: 6px;
      color: #333;
    }

    .form-control {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
    }

    .prompt-textarea {
      resize: vertical;
      min-height: 120px;
    }

    .form-actions {
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
    }

    /* No Selection */
    .no-selection {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .placeholder {
      text-align: center;
      color: #666;
    }

    .placeholder h4 {
      margin-bottom: 8px;
    }

    /* Buttons */
    .btn-primary {
      background: #2196f3;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }

    .btn-secondary {
      background: #f5f5f5;
      color: #333;
      border: 1px solid #ddd;
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }

    .btn-sm {
      background: #f0f0f0;
      border: 1px solid #ddd;
      padding: 2px 8px;
      border-radius: 3px;
      font-size: 11px;
      cursor: pointer;
    }

    .btn-danger {
      background: #ffebee;
      color: #d32f2f;
      border-color: #ffcdd2;
    }

    .btn-add-sub {
      background: #e8f5e8;
      color: #2e7d32;
      border-color: #c8e6c9;
    }

    .btn-add-sub:hover {
      background: #c8e6c9;
      color: #1b5e20;
    }

    .btn-rename {
      background: #fff3e0;
      color: #f57c00;
      border-color: #ffcc02;
    }

    .btn-rename:hover {
      background: #ffcc02;
      color: #e65100;
    }

    .btn-indent {
      background: #e3f2fd;
      color: #1976d2;
      border-color: #bbdefb;
      font-family: monospace;
      font-weight: bold;
    }

    .btn-indent:hover {
      background: #bbdefb;
      color: #0d47a1;
    }

    .btn-outdent {
      background: #fce4ec;
      color: #c2185b;
      border-color: #f8bbd9;
      font-family: monospace;
      font-weight: bold;
    }

    .btn-outdent:hover {
      background: #f8bbd9;
      color: #880e4f;
    }

    .toc-actions .btn-primary {
      font-size: 11px;
      padding: 4px 8px;
    }

    .form-hint {
      color: #666;
      font-size: 12px;
      margin-top: 4px;
      display: block;
    }

    optgroup {
      font-weight: 600;
      color: #333;
    }

    optgroup option {
      font-weight: normal;
      padding-left: 8px;
    }

    /* Drag and Drop Styles */
    .cdk-drag-placeholder {
      opacity: 0.3;
      background: #f0f0f0;
      border: 2px dashed #ccc;
      border-radius: 4px;
    }

    .cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .drag-preview {
      background: white;
      border: 1px solid #2196f3;
      border-radius: 6px;
      padding: 8px 12px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
      font-size: 14px;
      max-width: 250px;
    }

    .preview-content {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .preview-content .section-number {
      font-weight: 600;
      color: #2196f3;
      min-width: 40px;
    }

    .preview-content .section-title {
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cdk-drop-list-dragging .toc-item:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .cdk-drop-list-receiving {
      background: rgba(33, 150, 243, 0.05);
    }

    .toc-tree.cdk-drop-list-dragging {
      background: rgba(33, 150, 243, 0.02);
    }

    /* Enhanced drag feedback */
    .toc-item.cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .toc-item.cdk-drag-placeholder {
      background: rgba(33, 150, 243, 0.1);
      border: 2px dashed #2196f3;
      min-height: 48px;
      border-radius: 6px;
    }

    .drop-zone-indicator {
      position: absolute;
      left: 0;
      right: 0;
      height: 2px;
      background: #2196f3;
      border-radius: 1px;
      opacity: 0;
      transition: opacity 200ms ease;
      z-index: 1000;
    }

    .drop-zone-indicator.active {
      opacity: 1;
    }

    .drop-zone-indicator.as-child {
      background: #ff9800;
      margin-left: 32px;
    }

    .toc-item.drag-over-child {
      background: rgba(255, 152, 0, 0.1);
      border-left: 3px solid #ff9800;
    }

    .toc-item.drag-over-sibling {
      background: rgba(33, 150, 243, 0.1);
    }

    /* Prompts Section */
    .prompts-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .prompts-header h4 {
      margin: 0;
      color: #333;
      font-size: 16px;
    }

    .prompts-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .prompt-card {
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 16px;
      background: #fafafa;
      cursor: pointer;
      transition: all 0.2s;
    }

    .prompt-card:hover {
      border-color: #2196f3;
      background: #f3f9ff;
    }

    .prompt-card.selected {
      border-color: #2196f3;
      background: #e3f2fd;
      box-shadow: 0 2px 8px rgba(33, 150, 243, 0.2);
    }

    .prompt-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .prompt-header strong {
      flex: 1;
      color: #333;
    }

    .default-badge {
      background: #4caf50;
      color: white;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 500;
    }

    .prompt-actions {
      display: flex;
      gap: 4px;
      opacity: 0;
      transition: opacity 0.2s;
    }

    .prompt-card:hover .prompt-actions {
      opacity: 1;
    }

    .prompt-content {
      color: #666;
      font-size: 14px;
      line-height: 1.4;
    }

    .no-prompts {
      text-align: center;
      padding: 32px;
      color: #666;
      border: 2px dashed #e0e0e0;
      border-radius: 8px;
    }

    /* Instructions Section */
    .instructions-section {
      padding: 0;
      background: transparent;
    }

    .instructions-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #e0e0e0;
    }

    .instructions-header h3 {
      margin: 0;
      font-size: 16px;
      color: #333;
    }

    /* Improved Professional Panel Design */
    .panel {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
      overflow: hidden;
      margin-bottom: 24px;
      width: 100%;
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 24px;
      border-bottom: 1px solid #e5e7eb;
      background: #ffffff;
    }

    .panel-title {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: #111827;
      line-height: 1.3;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      border: none;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
      text-decoration: none;
    }

    .btn-primary {
      background: #000000;
      color: #ffffff;
    }

    .btn-primary:hover {
      background: #1a1a1a;
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.15);
    }

    .btn:focus-visible {
      outline: 2px solid #000000;
      outline-offset: 2px;
    }

    .style-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      padding: 24px;
      align-items: start;
    }

    .style-item {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .style-item.full-width {
      grid-column: 1 / -1;
      max-width: 50%;
    }

    .style-label {
      font-size: 12px;
      font-weight: 500;
      color: #374151;
      margin: 0;
      line-height: 1.4;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .style-value {
      background: #f7f8fa;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      padding: 14px 16px;
      color: #111827;
      font-size: 14px;
      line-height: 1.5;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-weight: 400;
      transition: all 0.2s ease;
      width: 100%;
      box-sizing: border-box;
    }

    .style-value:hover {
      background: #f1f3f4;
      border-color: #d1d5db;
    }

    /* Responsive Design */
    @media (max-width: 900px) {
      .panel-header {
        flex-direction: column;
        align-items: stretch;
        gap: 20px;
      }
      
      .style-grid {
        grid-template-columns: 1fr;
        gap: 16px;
        padding: 20px;
      }
      
      .style-item.full-width {
        grid-column: 1;
        max-width: 100%;
      }
    }

    @media (max-width: 600px) {
      .panel {
        margin: 0 -8px;
        border-radius: 8px;
      }
      
      .panel-header {
        padding: 20px;
      }
      
      .style-grid {
        padding: 16px;
        gap: 14px;
      }
      
      .style-value {
        padding: 12px 14px;
        font-size: 13px;
      }
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      backdrop-filter: blur(4px);
    }

    .modal-content {
      background: white;
      border-radius: 12px;
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      overflow: hidden;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
      animation: modalSlideIn 0.3s ease-out;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }

    .modal-header h4 {
      margin: 0;
      color: #333;
      font-size: 18px;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      color: #666;
      cursor: pointer;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      transition: background-color 0.2s;
    }

    .close-btn:hover {
      background: #e0e0e0;
      color: #333;
    }

    .modal-form {
      padding: 24px;
      max-height: calc(90vh - 140px);
      overflow-y: auto;
    }

    .modal-form .form-group {
      margin-bottom: 20px;
    }

    .modal-form .form-group:last-of-type {
      margin-bottom: 0;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }

    .style-builder {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
      align-items: end;
    }

    .style-select {
      min-width: 0; /* Allow shrinking in grid */
    }

    .form-control {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
      transition: border-color 0.2s;
    }

    .form-control:focus {
      outline: none;
      border-color: #2196f3;
      box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
    }

    .form-control option[value] {
      padding: 8px;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }

    .checkbox-label input[type="checkbox"] {
      margin: 0;
    }

    .form-actions {
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      margin-top: 20px;
    }

    /* Enhanced Button Styles */
    .btn-primary {
      background: linear-gradient(135deg, #2196f3, #1976d2);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-primary:hover {
      background: linear-gradient(135deg, #1976d2, #1565c0);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(33, 150, 243, 0.3);
    }

    .btn-secondary {
      background: white;
      color: #333;
      border: 1px solid #ddd;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-secondary:hover {
      background: #f5f5f5;
      border-color: #bbb;
    }

    .btn-danger {
      background: linear-gradient(135deg, #f44336, #d32f2f);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-danger:hover {
      background: linear-gradient(135deg, #d32f2f, #c62828);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(244, 67, 54, 0.3);
    }

    /* Animation */
    @keyframes modalSlideIn {
      from {
        opacity: 0;
        transform: scale(0.95) translateY(-20px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    /* Responsive Design */
    @media (max-width: 1200px) {
      .toc-panel {
        flex: 0 0 300px !important;
        min-width: 280px !important;
        max-width: 380px !important;
      }
    }

    @media (max-width: 768px) {
      .tab-navigation {
        flex-direction: column;
      }

      .tab-button {
        text-align: left;
        border-bottom: 1px solid #e0e0e0;
        border-right: none;
      }

      .tab-button.active {
        border-bottom-color: #e0e0e0;
        border-left: 3px solid #2196f3;
      }

      .split-layout {
        flex-direction: column;
        height: auto;
      }

      .toc-panel {
        flex: 0 0 280px !important;
        min-width: 260px !important;
        max-width: none;
      }

      .editor-panel {
        flex: none;
      }

      .modal-content {
        max-width: calc(100vw - 40px);
        margin: 20px;
      }

      .instructions-preview {
        grid-template-columns: 1fr;
      }

      .form-row {
        grid-template-columns: 1fr;
      }

      .style-builder {
        grid-template-columns: 1fr;
        gap: 12px;
      }

      .prompts-header {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }

      .prompt-header {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
      }

      .prompt-actions {
        opacity: 1;
        justify-content: center;
      }

      .toc-tree {
        padding: 8px !important;
        height: calc(100vh - 200px) !important;
      }

      .section-title {
        font-size: 13px !important;
        line-height: 1.4 !important;
      }

      .toc-node {
        padding: 6px !important;
        min-height: auto !important;
      }
    }
  `]
})
export class BrdTemplateComponent implements OnInit {
  tocItems: ExtendedBrdTemplateItem[] = [];
  selectedItem: ExtendedBrdTemplateItem | null = null;
  instructions: BrdInstruction = {
    fontFamily: '',
    fontSize: '',
    headingStyle: '',
    subHeadingStyle: '',
    bodyStyle: '',
    useTablesForRequirements: false,
    useBulletPoints: false,
    useNumberedLists: false,
    includeAcceptanceCriteria: false,
    tableFormat: '',
    bulletStyle: '',
    listFormat: '',
    sectionLayout: ''
  };
  
  // Tab management
  activeTab: 'template' | 'instructions' = 'template';
  
  // Modal states
  showPromptModal = false;
  showInstructionsModal = false;
  
  // Rename functionality
  renamingItem: ExtendedBrdTemplateItem | null = null;
  renameValue = '';
  showMainSectionModal = false;
  showSubsectionModal = false;
  
  // Form states
  editForm = {
    title: '',
    parentId: ''
  };
  
  // Section management
  selectedMainSectionForSub: ExtendedBrdTemplateItem | null = null;
  newSectionForm = {
    selectedTemplate: '',
    customTitle: ''
  };
  
  // Predefined templates
  mainSectionTemplates = [
    { id: 'introduction', title: 'Introduction', defaultPrompt: 'Generate an introduction section for the BRD.' },
    { id: 'scope', title: 'Scope', defaultPrompt: 'Define the scope of the project.' },
    { id: 'requirements', title: 'Requirements', defaultPrompt: 'List the requirements for the project.' },
    { id: 'stakeholders', title: 'Stakeholders', defaultPrompt: 'Identify project stakeholders.' },
    { id: 'assumptions', title: 'Assumptions', defaultPrompt: 'List project assumptions.' },
    { id: 'constraints', title: 'Constraints', defaultPrompt: 'Identify project constraints.' },
    { id: 'glossary', title: 'Glossary', defaultPrompt: 'Define terms and abbreviations.' },
    { id: 'appendix', title: 'Appendix', defaultPrompt: 'Additional supporting information.' },
    { id: 'custom', title: 'Custom Section', defaultPrompt: 'Custom section content.' }
  ];
  
  subsectionTemplates: { [key: string]: any[] } = {
    introduction: [
      { id: 'purpose', title: 'Purpose', defaultPrompt: 'Describe the purpose of the project.' },
      { id: 'overview', title: 'Overview', defaultPrompt: 'Provide an overview of the project.' },
      { id: 'background', title: 'Background', defaultPrompt: 'Explain the project background.' }
    ],
    scope: [
      { id: 'in-scope', title: 'In Scope', defaultPrompt: 'Define what is included in the project.' },
      { id: 'out-scope', title: 'Out of Scope', defaultPrompt: 'Define what is excluded from the project.' },
      { id: 'boundaries', title: 'Project Boundaries', defaultPrompt: 'Define project boundaries.' }
    ],
    requirements: [
      { id: 'functional', title: 'Functional Requirements', defaultPrompt: 'List functional requirements.' },
      { id: 'non-functional', title: 'Non-Functional Requirements', defaultPrompt: 'List non-functional requirements.' },
      { id: 'business-rules', title: 'Business Rules', defaultPrompt: 'Define business rules.' },
      { id: 'system-flow', title: 'System Flow', defaultPrompt: 'Describe system flow and processes.' }
    ],
    stakeholders: [
      { id: 'primary', title: 'Primary Stakeholders', defaultPrompt: 'Identify primary stakeholders.' },
      { id: 'secondary', title: 'Secondary Stakeholders', defaultPrompt: 'Identify secondary stakeholders.' },
      { id: 'roles', title: 'Roles and Responsibilities', defaultPrompt: 'Define roles and responsibilities.' }
    ],
    assumptions: [
      { id: 'business', title: 'Business Assumptions', defaultPrompt: 'List business assumptions.' },
      { id: 'technical', title: 'Technical Assumptions', defaultPrompt: 'List technical assumptions.' }
    ],
    constraints: [
      { id: 'technical', title: 'Technical Constraints', defaultPrompt: 'Identify technical constraints.' },
      { id: 'business', title: 'Business Constraints', defaultPrompt: 'Identify business constraints.' },
      { id: 'resource', title: 'Resource Constraints', defaultPrompt: 'Identify resource constraints.' }
    ],
    glossary: [
      { id: 'terms', title: 'Terms and Definitions', defaultPrompt: 'Define important terms.' },
      { id: 'abbreviations', title: 'Abbreviations', defaultPrompt: 'List abbreviations and acronyms.' }
    ],
    appendix: [
      { id: 'documents', title: 'Reference Documents', defaultPrompt: 'List reference documents.' },
      { id: 'diagrams', title: 'Diagrams and Charts', defaultPrompt: 'Include supporting diagrams.' }
    ]
  };
  
  // Prompt management
  selectedPrompt: BrdPrompt | null = null;
  promptForm = {
    title: '',
    content: '',
    isDefault: false
  };

  // Dropdown options for instructions
  fontFamilies = [
    'Arial, sans-serif',
    'Times New Roman, serif',
    'Calibri, sans-serif',
    'Helvetica, sans-serif',
    'Georgia, serif',
    'Verdana, sans-serif',
    'Tahoma, sans-serif',
    'Trebuchet MS, sans-serif'
  ];

  fontSizes = [
    '8pt', '9pt', '10pt', '11pt', '12pt', '13pt', '14pt', '15pt', '16pt', '18pt', '20pt', '22pt', '24pt'
  ];

  fontStyles = [
    'Normal',
    'Bold',
    'Italic',
    'Bold Italic',
    'Underline',
    'Bold Underline'
  ];

  colors = [
    '#000000', '#333333', '#666666', '#2c3e50', '#34495e', '#1976d2', '#2196f3', 
    '#4caf50', '#ff9800', '#f44336', '#9c27b0', '#795548'
  ];

  // Individual style properties for form binding
  headingWeight = 'Bold';
  headingSize = '14pt';
  headingColor = '#2c3e50';
  subHeadingWeight = 'Bold';
  subHeadingSize = '12pt';
  subHeadingColor = '#34495e';
  bodyWeight = 'Normal';
  bodySize = '11pt';
  bodyColor = '#2c3e50';

  constructor(
    private settingsService: SettingsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadToc();
    this.loadInstructions();
  }

  // Navigation
  goToHome() {
    this.router.navigate(['/']);
  }

  loadToc(): void {
    const rawItems = this.settingsService.getToc();
    this.tocItems = this.enhanceWithLevelAndNumber(rawItems);
  }

  loadInstructions(): void {
    this.instructions = this.settingsService.getInstructions();
    this.parseInstructionStyles();
  }

  private parseInstructionStyles(): void {
    // Parse heading style: "Bold, 14pt, #2c3e50"
    const headingParts = this.instructions.headingStyle.split(',').map(s => s.trim());
    this.headingWeight = headingParts[0] || 'Bold';
    this.headingSize = headingParts[1] || '14pt';
    this.headingColor = headingParts[2] || '#2c3e50';

    // Parse sub heading style: "Bold, 12pt, #34495e"
    const subHeadingParts = this.instructions.subHeadingStyle.split(',').map(s => s.trim());
    this.subHeadingWeight = subHeadingParts[0] || 'Bold';
    this.subHeadingSize = subHeadingParts[1] || '12pt';
    this.subHeadingColor = subHeadingParts[2] || '#34495e';

    // Parse body style: "Normal, 11pt, #2c3e50"
    const bodyParts = this.instructions.bodyStyle.split(',').map(s => s.trim());
    this.bodyWeight = bodyParts[0] || 'Normal';
    this.bodySize = bodyParts[1] || '11pt';
    this.bodyColor = bodyParts[2] || '#2c3e50';
  }

  private enhanceWithLevelAndNumber(items: BrdTemplateItem[]): ExtendedBrdTemplateItem[] {
    const enhanced = items.map(item => ({ ...item, level: 1, number: '1' }));
    
    // Calculate levels
    enhanced.forEach(item => {
      item.level = this.calculateLevel(item, enhanced);
    });
    
    // Calculate numbers
    enhanced.forEach(item => {
      item.number = this.calculateNumber(item, enhanced);
    });
    
    return enhanced;
  }

  private calculateLevel(item: BrdTemplateItem, allItems: BrdTemplateItem[]): number {
    let level = 1;
    let current = item;
    while (current.parentId) {
      level++;
      current = allItems.find(t => t.id === current.parentId)!;
      if (!current) break;
    }
    return level;
  }

  private calculateNumber(item: BrdTemplateItem, allItems: BrdTemplateItem[]): string {
    const siblings = allItems.filter(t => t.parentId === item.parentId);
    const index = siblings.indexOf(item) + 1;
    
    if (item.parentId) {
      const parent = allItems.find(t => t.id === item.parentId);
      const parentNumber = parent ? this.calculateNumber(parent, allItems) : '';
      return `${parentNumber}.${index}`;
    }
    
    return index.toString();
  }

  selectItem(item: ExtendedBrdTemplateItem): void {
    this.selectedItem = item;
    this.editForm = {
      title: item.title,
      parentId: item.parentId || ''
    };
    
    // Set the first prompt as selected by default
    if (item.prompts && item.prompts.length > 0) {
      this.selectedPrompt = item.prompts.find(p => p.isDefault) || item.prompts[0];
    } else {
      this.selectedPrompt = null;
    }
  }

  addRootSection(): void {
    this.newSectionForm = { selectedTemplate: '', customTitle: '' };
    this.showMainSectionModal = true;
  }

  addSubsection(parent: ExtendedBrdTemplateItem): void {
    this.selectedMainSectionForSub = parent;
    this.newSectionForm = { selectedTemplate: '', customTitle: '' };
    this.showSubsectionModal = true;
  }

  // Get only main sections (root level) for parent dropdown
  getMainSectionsForParent(): ExtendedBrdTemplateItem[] {
    if (!this.selectedItem) return this.tocItems.filter(item => !item.parentId);
    
    // Show only main sections, excluding self if it's a main section
    return this.tocItems.filter(item => 
      !item.parentId && item.id !== this.selectedItem!.id
    );
  }

  // Get subsections of a main section for subsection dropdown
  getSubsectionsForParent(): ExtendedBrdTemplateItem[] {
    if (!this.selectedItem) return [];
    
    const mainSections = this.tocItems.filter(item => !item.parentId);
    const allSubsections: ExtendedBrdTemplateItem[] = [];
    
    mainSections.forEach(section => {
      const subsections = this.tocItems.filter(item => 
        item.parentId === section.id && 
        item.id !== this.selectedItem!.id &&
        !this.isDescendant(item, this.selectedItem!.id)
      );
      allSubsections.push(...subsections);
    });
    
    return allSubsections;
  }

  // Check if current selected item is a main section
  isMainSection(): boolean {
    return this.selectedItem ? !this.selectedItem.parentId : false;
  }

  // Get the last subsection of a main section to show "Add Subsection" button
  getLastSubsection(mainSection: ExtendedBrdTemplateItem): ExtendedBrdTemplateItem | null {
    const subsections = this.tocItems.filter(item => item.parentId === mainSection.id);
    return subsections.length > 0 ? subsections[subsections.length - 1] : null;
  }

  // Check if we should show the Add Subsection button for this item
  shouldShowAddSubButton(item: ExtendedBrdTemplateItem): boolean {
    // Show for main sections (no parent)
    if (!item.parentId) return true;
    
    // Show for the last subsection of each main section
    const parentSection = this.tocItems.find(t => t.id === item.parentId);
    if (parentSection) {
      const lastSubsection = this.getLastSubsection(parentSection);
      return lastSubsection?.id === item.id;
    }
    
    return false;
  }

  // Add subsection directly under the selected item (allows unlimited nesting)
  addSubsectionToParent(item: ExtendedBrdTemplateItem): void {
    // Add subsection directly under this item, regardless of its level
    this.addSubsection(item);
  }

  deleteSection(item: ExtendedBrdTemplateItem): void {
    if (confirm(`Delete "${item.title}" and all its subsections?`)) {
      this.settingsService.deleteTocItem(item.id);
      this.loadToc();
      if (this.selectedItem?.id === item.id) {
        this.selectedItem = null;
      }
    }
  }

  getParentOptions(): ExtendedBrdTemplateItem[] {
    if (!this.selectedItem) return this.tocItems;
    
    // Exclude self and descendants to prevent circular references
    return this.tocItems.filter(item => 
      item.id !== this.selectedItem!.id && 
      !this.isDescendant(item, this.selectedItem!.id)
    );
  }

  private isDescendant(item: ExtendedBrdTemplateItem, ancestorId: string): boolean {
    let current = item;
    while (current.parentId) {
      if (current.parentId === ancestorId) return true;
      current = this.tocItems.find(t => t.id === current.parentId)!;
      if (!current) break;
    }
    return false;
  }

  // Helper method to generate nesting level indicators
  getNestingLevels(level: number): number[] {
    return Array.from({length: Math.max(0, level - 1)}, (_, i) => i + 1);
  }

  saveSection(): void {
    if (!this.selectedItem || !this.editForm.title.trim()) return;

    // Update the item
    this.selectedItem.title = this.editForm.title.trim();
    this.selectedItem.parentId = this.editForm.parentId || null;

    // Save to service
    this.settingsService.updateTocItem(this.selectedItem.id, {
      title: this.selectedItem.title,
      parentId: this.selectedItem.parentId
    });
    this.loadToc();
  }

  cancelEdit(): void {
    if (this.selectedItem) {
      this.selectItem(this.selectedItem); // Reset form
    }
  }

  // Tab Management
  switchTab(tab: 'template' | 'instructions'): void {
    this.activeTab = tab;
  }

  // Prompt Management Methods
  openAddPrompt(): void {
    this.promptForm = {
      title: '',
      content: '',
      isDefault: false
    };
    this.showPromptModal = true;
  }

  editPrompt(prompt: BrdPrompt): void {
    this.promptForm = {
      title: prompt.title,
      content: prompt.content,
      isDefault: prompt.isDefault
    };
    this.selectedPrompt = prompt;
    this.showPromptModal = true;
  }

  savePrompt(): void {
    if (!this.selectedItem || !this.promptForm.title.trim() || !this.promptForm.content.trim()) {
      return;
    }

    if (this.selectedPrompt?.id) {
      // Update existing prompt
      this.settingsService.updatePrompt(this.selectedItem.id, this.selectedPrompt.id, {
        title: this.promptForm.title.trim(),
        content: this.promptForm.content.trim(),
        isDefault: this.promptForm.isDefault
      });
    } else {
      // Add new prompt
      this.settingsService.addPrompt(this.selectedItem.id, {
        title: this.promptForm.title.trim(),
        content: this.promptForm.content.trim(),
        isDefault: this.promptForm.isDefault
      });
    }

    this.loadToc();
    this.showPromptModal = false;
    this.selectedPrompt = null;
  }

  deletePrompt(prompt: BrdPrompt): void {
    if (!this.selectedItem) return;
    
    if (confirm(`Delete prompt "${prompt.title}"?`)) {
      this.settingsService.deletePrompt(this.selectedItem.id, prompt.id);
      this.loadToc();
      if (this.selectedPrompt?.id === prompt.id) {
        this.selectedPrompt = null;
      }
    }
  }

  setDefaultPrompt(prompt: BrdPrompt): void {
    if (!this.selectedItem) return;
    
    this.settingsService.setDefaultPrompt(this.selectedItem.id, prompt.id);
    this.loadToc();
  }

  selectPrompt(prompt: BrdPrompt): void {
    this.selectedPrompt = prompt;
  }

  // Instructions Management Methods
  openInstructionsModal(): void {
    this.parseInstructionStyles(); // Ensure we have the latest parsed values
    this.showInstructionsModal = true;
  }

  saveInstructions(): void {
    // Combine individual selections back into instruction format
    this.instructions.headingStyle = `${this.headingWeight}, ${this.headingSize}, ${this.headingColor}`;
    this.instructions.subHeadingStyle = `${this.subHeadingWeight}, ${this.subHeadingSize}, ${this.subHeadingColor}`;
    this.instructions.bodyStyle = `${this.bodyWeight}, ${this.bodySize}, ${this.bodyColor}`;
    
    this.settingsService.saveInstructions(this.instructions);
    this.showInstructionsModal = false;
  }

  resetInstructions(): void {
    if (confirm('Reset instructions to default values?')) {
      this.settingsService.resetInstructions();
      this.loadInstructions();
    }
  }

  closeModal(): void {
    this.showPromptModal = false;
    this.showInstructionsModal = false;
    this.showMainSectionModal = false;
    this.showSubsectionModal = false;
    this.selectedPrompt = null;
    this.selectedMainSectionForSub = null;
    this.newSectionForm = { selectedTemplate: '', customTitle: '' };
  }

  // Rename functionality
  startRename(item: ExtendedBrdTemplateItem): void {
    this.renamingItem = item;
    this.renameValue = item.title;
    
    // Focus the input after DOM update
    setTimeout(() => {
      const input = document.querySelector('.rename-input') as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    }, 50);
  }

  cancelRename(): void {
    this.renamingItem = null;
    this.renameValue = '';
  }

  saveRename(): void {
    if (!this.renamingItem || !this.renameValue.trim()) {
      this.cancelRename();
      return;
    }

    // Update the item title
    this.settingsService.updateTocItem(this.renamingItem.id, {
      title: this.renameValue.trim()
    });

    // Refresh the TOC and clear rename state
    this.loadToc();
    this.cancelRename();

    // If this was the selected item, update the form
    if (this.selectedItem?.id === this.renamingItem.id) {
      const updatedItem = this.tocItems.find(item => item.id === this.renamingItem!.id);
      if (updatedItem) {
        this.selectItem(updatedItem);
      }
    }
  }

  onRenameKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.saveRename();
    } else if (event.key === 'Escape') {
      this.cancelRename();
    }
  }

  // Main Section Management
  saveMainSection(): void {
    if (!this.newSectionForm.selectedTemplate) return;
    
    const template = this.mainSectionTemplates.find(t => t.id === this.newSectionForm.selectedTemplate);
    if (!template) return;
    
    const title = this.newSectionForm.selectedTemplate === 'custom' 
      ? this.newSectionForm.customTitle.trim() 
      : template.title;
      
    if (!title) return;
    
    const newItem = this.settingsService.addTocItem(title, template.defaultPrompt, null);
    this.loadToc();
    this.selectItem(newItem);
    this.closeModal();
  }

  // Subsection Management
  saveSubsection(): void {
    if (!this.selectedMainSectionForSub || !this.newSectionForm.selectedTemplate) return;
    
    const mainSectionType = this.getMainSectionType(this.selectedMainSectionForSub);
    const subsectionTemplates = this.subsectionTemplates[mainSectionType] || [];
    const template = subsectionTemplates.find(t => t.id === this.newSectionForm.selectedTemplate);
    
    if (!template && this.newSectionForm.selectedTemplate !== 'custom') return;
    
    const title = this.newSectionForm.selectedTemplate === 'custom' 
      ? this.newSectionForm.customTitle.trim() 
      : template?.title || 'New Subsection';
      
    const defaultPrompt = template?.defaultPrompt || 'Provide content for this subsection.';
      
    if (!title) return;
    
    const newItem = this.settingsService.addTocItem(title, defaultPrompt, this.selectedMainSectionForSub.id);
    this.loadToc();
    this.selectItem(newItem);
    this.closeModal();
  }

  // Get main section type based on title for subsection mapping
  getMainSectionType(section: ExtendedBrdTemplateItem): string {
    const title = section.title.toLowerCase();
    if (title.includes('introduction')) return 'introduction';
    if (title.includes('scope')) return 'scope';
    if (title.includes('requirement')) return 'requirements';
    if (title.includes('stakeholder')) return 'stakeholders';
    if (title.includes('assumption')) return 'assumptions';
    if (title.includes('constraint')) return 'constraints';
    if (title.includes('glossary') || title.includes('definition') || title.includes('abbreviation')) return 'glossary';
    if (title.includes('appendix')) return 'appendix';
    return 'custom';
  }

  // Get available subsections for selected main section
  getAvailableSubsections(): any[] {
    if (!this.selectedMainSectionForSub) return [];
    const mainSectionType = this.getMainSectionType(this.selectedMainSectionForSub);
    const subsections = this.subsectionTemplates[mainSectionType] || [];
    return [...subsections, { id: 'custom', title: 'Custom Subsection', defaultPrompt: 'Custom subsection content.' }];
  }

  // Drag and Drop Methods
  onTocItemDrop(event: CdkDragDrop<ExtendedBrdTemplateItem[]>): void {
    if (event.previousIndex === event.currentIndex) return;

    const draggedItem = this.tocItems[event.previousIndex];
    const targetItem = this.tocItems[event.currentIndex];

    // Prevent invalid moves (e.g., making a parent its own child)
    if (this.isInvalidMove(draggedItem, targetItem)) {
      console.warn('Invalid drag operation: Cannot move item to its descendant');
      return;
    }

    // Perform hierarchical reordering
    this.reorderHierarchically(draggedItem, event.previousIndex, event.currentIndex);
  }

  private isInvalidMove(draggedItem: ExtendedBrdTemplateItem, targetItem: ExtendedBrdTemplateItem): boolean {
    // Check if target is a descendant of dragged item
    return this.isDescendantOf(targetItem, draggedItem);
  }

  private isDescendantOf(potentialDescendant: ExtendedBrdTemplateItem, ancestor: ExtendedBrdTemplateItem): boolean {
    let current = potentialDescendant;
    while (current.parentId) {
      if (current.parentId === ancestor.id) return true;
      current = this.tocItems.find(item => item.id === current.parentId)!;
      if (!current) break;
    }
    return false;
  }

  private reorderHierarchically(draggedItem: ExtendedBrdTemplateItem, oldIndex: number, newIndex: number): void {
    // Simple reordering within the same level
    moveItemInArray(this.tocItems, oldIndex, newIndex);

    // Update parent relationships based on position
    this.updateParentRelationships(draggedItem, newIndex);
    
    // Save and reload
    this.reorderTocItems();
  }

  private updateParentRelationships(draggedItem: ExtendedBrdTemplateItem, newIndex: number): void {
    const items = this.tocItems;
    
    // Find the new parent based on the item's position and indentation rules
    let newParentId: string | undefined = undefined;
    
    // Look at previous items to determine the correct parent
    for (let i = newIndex - 1; i >= 0; i--) {
      const prevItem = items[i];
      
      // Ensure both items have level properties
      if (typeof prevItem.level !== 'number' || typeof draggedItem.level !== 'number') {
        continue;
      }
      
      // If we find an item at the same level or higher, that could be our parent context
      if (prevItem.level < draggedItem.level) {
        // This item is at a higher level, so it could be our parent
        newParentId = prevItem.id;
        break;
      } else if (prevItem.level === draggedItem.level && prevItem.parentId) {
        // Same level, so we share the same parent
        newParentId = prevItem.parentId;
        break;
      }
    }
    
    // Update the dragged item's parent
    draggedItem.parentId = newParentId;
  }

  // Methods for changing hierarchy levels
  canIndentSection(item: ExtendedBrdTemplateItem): boolean {
    const currentIndex = this.tocItems.indexOf(item);
    if (currentIndex <= 0) return false;

    // Check if there's a previous sibling at the same level
    for (let i = currentIndex - 1; i >= 0; i--) {
      const prevItem = this.tocItems[i];
      if (prevItem.level === item.level) {
        return true;
      }
    }
    return false;
  }

  indentSection(item: ExtendedBrdTemplateItem): void {
    const currentIndex = this.tocItems.indexOf(item);
    if (currentIndex <= 0) return;

    // Find the previous sibling at the same level to become the parent
    for (let i = currentIndex - 1; i >= 0; i--) {
      const prevItem = this.tocItems[i];
      if (prevItem.level === item.level) {
        item.parentId = prevItem.id;
        this.reorderTocItems();
        return;
      }
    }
  }

  outdentSection(item: ExtendedBrdTemplateItem): void {
    if (!item.parentId) return; // Already at root level

    // Find the current parent
    const parent = this.tocItems.find(t => t.id === item.parentId);
    if (parent) {
      // Move to the same level as the parent
      item.parentId = parent.parentId;
      this.reorderTocItems();
    }
  }

  // Enhanced drag drop with level change detection
  canDropAsChild(draggedItem: ExtendedBrdTemplateItem, targetItem: ExtendedBrdTemplateItem): boolean {
    // Prevent making an item a child of its own descendant
    return !this.isDescendantOf(targetItem, draggedItem);
  }

  dropAsChild(draggedItem: ExtendedBrdTemplateItem, targetItem: ExtendedBrdTemplateItem): void {
    if (!this.canDropAsChild(draggedItem, targetItem)) return;
    
    draggedItem.parentId = targetItem.id;
    this.reorderTocItems();
  }

  private reorderTocItems(): void {
    // Convert back to BrdTemplateItem[] while maintaining the new order
    const reorderedItems: BrdTemplateItem[] = this.tocItems.map((item) => ({
      id: item.id,
      title: item.title,
      parentId: item.parentId,
      prompts: item.prompts || [],
      isDefault: item.isDefault || false,
      locked: item.locked || false
    }));

    // Save to service
    this.settingsService.saveToc(reorderedItems);
    
    // Reload to recalculate numbers and levels
    this.loadToc();
  }
}