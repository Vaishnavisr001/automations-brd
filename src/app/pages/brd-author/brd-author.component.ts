import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HeaderComponent } from '../../shared/header/header.component';
import { BrdTemplateService } from '../../core/brd-template.service';
import { ProjectService } from '../../core/project.service';
import { NotificationService } from '../../core/notification.service';
import { AuthService } from '../../core/auth.service';
import { SettingsService } from '../../services/settings.service';
import { Project, SectionVersion } from '../../core/models';
import { BrdInstruction } from '../../data/brd-instructions.data';

@Component({
  selector: 'app-brd-author',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, RouterModule],
  templateUrl: './brd-author.component.html',
  styleUrls: ['./brd-author.component.css']
})
export class BrdAuthorComponent {
  project: Project | null = null;
  toc: any[] = [];
  tree: any[] = [];
  selectedSectionId: string | null = null;
  selectedSection: any | null = null;

  // editor
  editorContent = '';
  currentPrompt = '';
  promptEditable = false;

  // versioning
  versions: SectionVersion[] = [];
  selectedVersionIndex: number | null = null;

  // UI states
  showVersionDropdown = false;
  showFullEditorModal = false;
  showChatDrawer = false;
  generating = false;

  // chat input
  newCommentText = '';
  
  // AI chat functionality
  aiChatMessages: Array<{id: string, type: 'user' | 'ai', message: string, timestamp: Date}> = [];
  newAiPrompt = '';

  // redline modal
  showRedlineModal = false;
  redlineLeft = '';
  redlineRight = '';
  redlineHtml = '';

  // Maker-Checker workflow
  showSubmitModal = false;
  submittedForReview = false;

  // TOC expand/collapse
  expandedParents = new Set<string>();
  showAddSectionModal = false;
  tocSearchText = '';

  // Sidebar properties (same as project details)
  sidebarCollapsed = false;
  showHomeView = true;
  settingsSubmenuOpen = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private brdTemplateService: BrdTemplateService,
    private projectService: ProjectService,
    private notifications: NotificationService,
    public auth: AuthService,
    private settingsService: SettingsService
  ) {}

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.project = this.projectService.getProject(id);

    await this.brdTemplateService.loadTemplate();
    this.toc = this.brdTemplateService.getToc();
    this.buildTree();

    // select first available section
    if (this.project && this.project.currentSectionId) this.selectSectionById(this.project.currentSectionId);
    else {
      const first = this.tree[0];
      if (first) {
        const pick = first.children && first.children.length ? first.children[0] : first;
        this.selectSectionById(pick.id);
      }
    }
  }

  buildTree() {
    const map = new Map<string, any>();
    this.toc.forEach((t: any) => map.set(t.id, { ...t, children: [] }));
    const roots: any[] = [];
    map.forEach(v => {
      if (!v.parentId) roots.push(v);
      else {
        const parent = map.get(v.parentId);
        if (parent) parent.children.push(v);
        else roots.push(v);
      }
    });
    // sort by id (works for "1", "1.1", "2", etc.)
    roots.sort((a,b)=> this.compareId(a.id, b.id));
    roots.forEach(r => r.children.sort((a:any,b:any)=> this.compareId(a.id,b.id)));
    this.tree = roots;
    // expand all parents by default
    this.tree.forEach(parent => {
      if (parent.children && parent.children.length > 0) {
        this.expandedParents.add(parent.id);
      }
    });
  }

  compareId(a: string, b: string) {
    const A = a.split('.').map(x => parseInt(x, 10));
    const B = b.split('.').map(x => parseInt(x, 10));
    for (let i=0;i<Math.max(A.length,B.length);i++) {
      const av = A[i] || 0; const bv = B[i] || 0;
      if (av !== bv) return av - bv;
    }
    return 0;
  }

  toggleParentExpanded(parentId: string) {
    if (this.expandedParents.has(parentId)) {
      this.expandedParents.delete(parentId);
    } else {
      this.expandedParents.add(parentId);
    }
  }

  isParentExpanded(parentId: string): boolean {
    return this.expandedParents.has(parentId);
  }

  openAddSectionModal() {
    this.showAddSectionModal = true;
    // TODO: Implement add section functionality with modal
    this.notifications.push('Add Section feature coming soon', 'info');
    this.showAddSectionModal = false;
  }

  get filteredTree() {
    if (!this.tocSearchText.trim()) {
      return this.tree;
    }
    const searchLower = this.tocSearchText.toLowerCase();
    return this.tree.filter(parent => {
      const parentMatches = parent.title.toLowerCase().includes(searchLower) || parent.id.includes(searchLower);
      const childMatches = parent.children?.some((child: any) => 
        child.title.toLowerCase().includes(searchLower) || child.id.includes(searchLower)
      );
      return parentMatches || childMatches;
    });
  }

  selectSectionById(id: string | null) {
    if (!id) return;
    const sec = this.toc.find((t:any)=>t.id === id);
    if (!sec) return;
    this.selectedSectionId = id;
    this.selectedSection = sec;
    this.currentPrompt = sec.prompt || '';
    this.promptEditable = !sec.default; // default sections non-editable
    this.loadVersionsForSection(id);

    if (this.project) {
      this.project.currentSectionId = id;
      this.projectService.updateProject(this.project);
    }
  }

  loadVersionsForSection(sectionId: string) {
    if (!this.project) { this.versions = []; return; }
    const map = this.project.sectionVersions || {};
    const arr = (map[sectionId] || []).slice().reverse(); // newest first
    this.versions = arr;
    this.selectedVersionIndex = this.versions.length ? 0 : null;
    this.editorContent = this.selectedVersionIndex !== null ? this.versions[0].content : '';
  }

  async generateContent() {
    if (!this.selectedSectionId || !this.project) return;
    this.generating = true;
    
    // Get the section-specific prompt
    const sectionPrompt = (this.promptEditable && this.currentPrompt) ? this.currentPrompt : (this.selectedSection?.prompt || '');
    
    // Get BRD formatting instructions from settings
    const brdInstructions = this.settingsService.getInstructions();
    
    // Combine formatting instructions with the section prompt
    const combinedPrompt = this.buildCombinedPrompt(brdInstructions, sectionPrompt, this.selectedSection.title);
    
    // simulate AI call (replace with real API)
    await new Promise(r => setTimeout(r, 900));
    const generated = `Generated BRD Content for: ${this.selectedSection.title}\n\n=== COMBINED PROMPT USED ===\n${combinedPrompt}\n\n=== GENERATED CONTENT ===\n(Generated at ${new Date().toLocaleString()})\n\nThis is sample BRD content that would be generated using the formatting instructions and section-specific prompts. Replace with actual AI integration.`;

    // create version
    const version: SectionVersion = {
      id: 'v' + Date.now(),
      sectionId: this.selectedSectionId,
      prompt: combinedPrompt,
      content: generated,
      author: this.auth.currentUser?.name || 'Unknown',
      createdAt: new Date(),
      approved: false
    };

    this.project.sectionVersions = this.project.sectionVersions || {};
    this.project.sectionVersions[this.selectedSectionId] = this.project.sectionVersions[this.selectedSectionId] || [];
    this.project.sectionVersions[this.selectedSectionId].push(version);

    // activity
    this.project.activity = this.project.activity || [];
    this.project.activity.push({ id: Math.random(), timestamp: new Date(), user: this.auth.currentUser?.name || 'Unknown', action: 'BRD Generated', details: `Generated ${this.selectedSectionId}` });

    this.projectService.updateProject(this.project);
    this.loadVersionsForSection(this.selectedSectionId);
    this.editorContent = generated;
    this.generating = false;

    this.notifications.push(`Content generated for ${this.selectedSection.title}`, 'success');
  }

  /**
   * Combines BRD Instructions with section-specific prompts
   */
  private buildCombinedPrompt(instructions: BrdInstruction, sectionPrompt: string, sectionTitle: string): string {
    const combinedPrompt = `
==== BRD GENERATION INSTRUCTIONS ====

DOCUMENT FORMATTING REQUIREMENTS:
• Font: ${instructions.fontFamily}
• Font Size: ${instructions.fontSize}
• Heading Style: ${instructions.headingStyle}
• Sub-heading Style: ${instructions.subHeadingStyle}
• Body Text Style: ${instructions.bodyStyle}

CONTENT STRUCTURE REQUIREMENTS:
• Tables for Requirements: ${instructions.useTablesForRequirements ? 'YES' : 'NO'}
• Use Bullet Points: ${instructions.useBulletPoints ? 'YES' : 'NO'}
• Use Numbered Lists: ${instructions.useNumberedLists ? 'YES' : 'NO'}
• Include Acceptance Criteria: ${instructions.includeAcceptanceCriteria ? 'YES' : 'NO'}

FORMATTING GUIDELINES:
• Table Format: ${instructions.tableFormat}
• Bullet Style: ${instructions.bulletStyle}
• List Format: ${instructions.listFormat}
• Section Layout: ${instructions.sectionLayout}

==== SECTION-SPECIFIC REQUIREMENTS ====
Section: ${sectionTitle}

SPECIFIC INSTRUCTIONS FOR THIS SECTION:
${sectionPrompt}

==== TASK ====
Generate professional BRD content for the "${sectionTitle}" section following the above formatting requirements and specific instructions. Ensure the content follows the specified styling, uses the required formatting elements (tables, bullets, lists as specified), and maintains professional BRD standards.
`;
    
    return combinedPrompt.trim();
  }

  // Save edited editor content as new version
  saveEditedContentAsVersion() {
    if (!this.selectedSectionId || !this.project) return;
    const version: SectionVersion = {
      id: 'v' + Date.now(),
      sectionId: this.selectedSectionId,
      prompt: this.currentPrompt,
      content: this.editorContent,
      author: this.auth.currentUser?.name || 'Unknown',
      createdAt: new Date(),
      approved: false
    };
    this.project.sectionVersions = this.project.sectionVersions || {};
    this.project.sectionVersions[this.selectedSectionId] = this.project.sectionVersions[this.selectedSectionId] || [];
    this.project.sectionVersions[this.selectedSectionId].push(version);
    this.projectService.updateProject(this.project);
    this.loadVersionsForSection(this.selectedSectionId);
    this.notifications.push('Saved new version', 'success');
  }

  selectVersion(index: number) {
    if (index < 0 || index >= this.versions.length) return;
    this.selectedVersionIndex = index;
    this.editorContent = this.versions[index].content;
  }

  // APPROVAL WORKFLOW
  approveVersion(versionId: string) {
    if (!this.project?.sectionVersions) return;
    for (const key of Object.keys(this.project.sectionVersions || {})) {
      const arr = this.project.sectionVersions[key];
      if (arr) {
        const v = arr.find((x: SectionVersion) => x.id === versionId);
        if (v) {
          v.approved = true;
          v.approvedBy = this.auth.currentUser?.name || 'Unknown';
          v.approvedAt = new Date();
          this.projectService.updateProject(this.project);
          this.project.activity = this.project.activity || [];
          this.project.activity.push({ id: Math.random(), timestamp: new Date(), user: this.auth.currentUser?.name || 'Unknown', action: 'BRD Approved', details: `Approved ${versionId} for ${key}` });
          this.notifications.push(`Approved version ${versionId}`, 'success');

          // send notification to maker(s)
          this.notifications.push(`Notify Maker: Section ${key} approved by ${v.approvedBy}`, 'info');

          return;
        }
      }
    }
  }

  rejectVersion(versionId: string, reason?: string) {
    if (!this.project?.sectionVersions) return;
    for (const key of Object.keys(this.project.sectionVersions || {})) {
      const arr = this.project.sectionVersions[key];
      if (arr) {
        const v = arr.find((x: SectionVersion) => x.id === versionId);
        if (v) {
          v.approved = false;
          v.rejected = true;
          v.rejectedBy = this.auth.currentUser?.name || 'Unknown';
          v.rejectedAt = new Date();
          v.rejectionReason = reason || 'Rejected';
          this.projectService.updateProject(this.project);
          this.project.activity = this.project.activity || [];
          this.project.activity.push({ id: Math.random(), timestamp: new Date(), user: this.auth.currentUser?.name || 'Unknown', action: 'BRD Rejected', details: `Rejected ${versionId} for ${key}` });
          this.notifications.push(`Rejected version ${versionId}`, 'warning');
          return;
        }
      }
    }
  }

  // Helper method to expose Object.keys in template
  getObjectKeys(obj: any): string[] {
    return Object.keys(obj || {});
  }

  // CHAT / COMMENTS
  postComment() {
    if (!this.project || !this.selectedSectionId || !this.newCommentText.trim()) return;
    const author = this.auth.currentUser?.name || 'Unknown';
    this.projectService.addComment(this.project.id, this.selectedSectionId, author, this.newCommentText.trim());
    this.newCommentText = '';
    // add activity & notify
    this.project.activity = this.project.activity || [];
    this.project.activity.push({ id: Math.random(), timestamp: new Date(), user: author, action: 'Comment Added', details: `Comment on ${this.selectedSectionId}` });
    this.projectService.updateProject(this.project);
    this.notifications.push('Comment added', 'info');
  }

  getComments() {
    if (!this.project || !this.selectedSectionId) return [];
    return this.projectService.getComments(this.project.id, this.selectedSectionId);
  }

  toggleChatDrawer() {
    this.showChatDrawer = !this.showChatDrawer;
  }

  // AI Chat functionality
  async sendAiPrompt() {
    if (!this.newAiPrompt.trim() || !this.selectedSectionId) return;

    const userMessage = {
      id: 'msg' + Date.now(),
      type: 'user' as const,
      message: this.newAiPrompt,
      timestamp: new Date()
    };
    
    this.aiChatMessages.push(userMessage);
    const prompt = this.newAiPrompt;
    this.newAiPrompt = '';

    // Simulate AI processing
    const aiMessage = {
      id: 'ai' + Date.now(),
      type: 'ai' as const,
      message: 'Processing your request...',
      timestamp: new Date()
    };
    this.aiChatMessages.push(aiMessage);

    // Generate new content based on AI prompt
    setTimeout(async () => {
      const aiResponse = `Based on your prompt: "${prompt}", I've generated updated content for section ${this.selectedSectionId}. The new content incorporates your requirements and has been saved as a new version.`;
      
      aiMessage.message = aiResponse;
      
      // Generate new content version
      await this.generateContentFromAiPrompt(prompt);
    }, 1000);
  }

  async generateContentFromAiPrompt(prompt: string) {
    if (!this.selectedSectionId || !this.selectedSection) return;

    // Save current content as previous version if not already saved
    if (this.editorContent && this.editorContent !== this.selectedSection.content) {
      await this.saveEditedContentAsVersion();
    }

    // Simulate AI content generation
    const aiGenerated = `# ${this.selectedSection.title}

## AI-Generated Content (Based on your prompt)

**Prompt Used**: ${prompt}

## Generated Response

This section has been updated based on your specific requirements. The AI has analyzed your prompt and generated relevant content that addresses:

- Key requirements mentioned in your prompt
- Best practices for this section type
- Integration with overall BRD structure
- Compliance with documentation standards

### Implementation Details

[AI-generated content based on the prompt: "${prompt}"]

### Technical Specifications

[Detailed specifications will be populated based on the specific prompt requirements]

### Dependencies and Assumptions

- Dependencies identified from prompt analysis
- Assumptions made during generation
- Integration points with other sections

---
*Generated by AI on ${new Date().toLocaleString()} using prompt: "${prompt}"*`;

    // Create new version
    const version: SectionVersion = {
      id: 'v' + Date.now(),
      sectionId: this.selectedSectionId,
      prompt: prompt,
      content: aiGenerated,
      author: this.auth.currentUser?.name || 'AI Assistant',
      createdAt: new Date(),
      approved: false,
      rejected: false
    };

    // Add version to project
    if (!this.project || !this.selectedSectionId) return;
    
    if (!this.project.sectionVersions) {
      this.project.sectionVersions = {};
    }
    if (!this.project.sectionVersions[this.selectedSectionId]) {
      this.project.sectionVersions[this.selectedSectionId] = [];
    }
    this.project.sectionVersions[this.selectedSectionId].push(version);
    
    // Update versions array
    this.versions = this.project.sectionVersions[this.selectedSectionId] || [];
    this.editorContent = aiGenerated;
    
    // Add to activity log
    if (!this.project.activity) {
      this.project.activity = [];
    }
    this.project.activity.push({
      id: Date.now(),
      user: this.auth.currentUser?.name || 'Unknown',
      action: 'AI Content Generated',
      details: `Generated new content for section ${this.selectedSectionId} using AI prompt`,
      timestamp: new Date()
    });

    // Save project
    this.projectService.updateProject(this.project);
    this.notifications.push('AI content generated successfully!', 'success');
  }

  // REDLINE (basic LCS-based word diff -> produces HTML with <ins>/<del>)
  openRedline(versionA: SectionVersion | null, versionB: SectionVersion | null) {
    if (!versionA || !versionB) return;
    this.redlineLeft = versionA.content;
    this.redlineRight = versionB.content;
    this.redlineHtml = this.makeRedlineHtml(versionA.content, versionB.content);
    this.showRedlineModal = true;
  }
  closeRedline() { this.showRedlineModal = false; this.redlineHtml = ''; }

  // LCS diff adapted for words
  makeRedlineHtml(a: string, b: string) {
    const aw = a.split(/\s+/);
    const bw = b.split(/\s+/);
    const n = aw.length, m = bw.length;
    // build LCS table
    const dp: number[][] = Array.from({length: n+1}, ()=> Array(m+1).fill(0));
    for (let i=n-1;i>=0;i--){
      for (let j=m-1;j>=0;j--){
        if (aw[i] === bw[j]) dp[i][j] = 1 + dp[i+1][j+1];
        else dp[i][j] = Math.max(dp[i+1][j], dp[i][j+1]);
      }
    }
    // walk to build diff
    let i=0, j=0;
    const out: string[] = [];
    while (i<n && j<m) {
      if (aw[i] === bw[j]) {
        out.push(escapeHtml(aw[i]));
        i++; j++;
      } else if (dp[i+1][j] >= dp[i][j+1]) {
        // delete aw[i]
        out.push(`<del style="background:#ffecec;color:#d00;padding:0 2px;margin:0 1px">${escapeHtml(aw[i])}</del>`);
        i++;
      } else {
        // add bw[j]
        out.push(`<ins style="background:#e6ffed;color:#086;padding:0 2px;margin:0 1px">${escapeHtml(bw[j])}</ins>`);
        j++;
      }
    }
    // remaining deletions
    while (i<n) { out.push(`<del style="background:#ffecec;color:#d00;padding:0 2px;margin:0 1px">${escapeHtml(aw[i])}</del>`); i++; }
    while (j<m) { out.push(`<ins style="background:#e6ffed;color:#086;padding:0 2px;margin:0 1px">${escapeHtml(bw[j])}</ins>`); j++; }
    return `<div style="line-height:1.6">${out.join(' ')}</div>`;
  }

  // CONSOLIDATE
  isConsolidateEnabled(): boolean {
    if (!this.project) return false;
    // flatten toc to simple list in order (top-level then children)
    const flat: {id:string, title:string}[] = [];
    for (const p of this.tree) {
      flat.push({id: p.id, title: p.title});
      if (p.children) p.children.forEach((c:any)=> flat.push({id:c.id, title:c.title}));
    }
    return this.projectService.allSectionsApproved(this.project.id, flat);
  }

  consolidateAndDownload() {
    if (!this.project) return;
    // build flat toc as above
    const flat: {id:string, title:string}[] = [];
    for (const p of this.tree) {
      flat.push({id: p.id, title: p.title});
      if (p.children) p.children.forEach((c:any)=> flat.push({id:c.id, title:c.title}));
    }
    if (!this.projectService.allSectionsApproved(this.project.id, flat)) {
      this.notifications.push('All sections must have an approved version to consolidate', 'warning');
      return;
    }
    const md = this.projectService.buildConsolidatedMarkdown(this.project.id, flat);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${this.project.name || 'BRD'}-consolidated.md`;
    a.click();
    URL.revokeObjectURL(url);
    this.notifications.push('Consolidated BRD downloaded', 'success');
  }

  // Additional UI methods
  openFullEditor() {
    this.showFullEditorModal = true;
  }

  closeFullEditor() {
    this.showFullEditorModal = false;
  }

  // MAKER-CHECKER WORKFLOW METHODS

  // Check if user is maker or checker
  isMaker(): boolean {
    return this.auth.currentUser?.role === 'Maker';
  }

  isChecker(): boolean {
    return this.auth.currentUser?.role === 'Checker';
  }

  // Check if all sections have at least one version (for submit button)
  canSubmitForReview(): boolean {
    if (!this.project || !this.isMaker()) return false;
    
    const flat: {id:string}[] = [];
    for (const p of this.tree) {
      flat.push({id: p.id});
      if (p.children) p.children.forEach((c:any)=> flat.push({id:c.id}));
    }

    return flat.every(section => {
      const versions = this.project?.sectionVersions?.[section.id] || [];
      return versions.length > 0;
    });
  }

  // Submit all sections for checker review
  submitForReview() {
    if (!this.project || !this.canSubmitForReview()) return;
    
    this.submittedForReview = true;
    this.project.submittedAt = new Date();
    this.project.submittedBy = this.auth.currentUser?.name;
    this.projectService.updateProject(this.project);

    // Send notification to all checkers
    this.notifications.push('BRD sections submitted for review', 'success');
    
    // Add activity log
    this.project.activity = this.project.activity || [];
    this.project.activity.push({
      id: Date.now(),
      user: this.auth.currentUser?.name || 'Unknown',
      action: 'Submitted BRD for review',
      details: 'All sections are ready for checker review',
      timestamp: new Date()
    });

    this.showSubmitModal = false;
  }

  // Check if section is approved by checker
  isSectionApproved(sectionId: string): boolean {
    if (!this.project) return false;
    const versions = this.project.sectionVersions?.[sectionId] || [];
    return versions.some(v => v.approved);
  }

  // Get section approval status for UI
  getSectionStatus(sectionId: string): 'none' | 'submitted' | 'approved' | 'rejected' {
    if (!this.project) return 'none';
    const versions = this.project.sectionVersions?.[sectionId] || [];
    
    if (versions.length === 0) return 'none';
    if (versions.some(v => v.approved)) return 'approved';
    if (versions.some(v => v.rejected)) return 'rejected';
    if (this.submittedForReview || this.project.submittedAt) return 'submitted';
    return 'none';
  }

  // Approve section (for checkers)
  approveSectionFromToc(sectionId: string) {
    if (!this.project || !this.isChecker()) return;
    
    const versions = this.project.sectionVersions?.[sectionId] || [];
    const latestVersion = versions[versions.length - 1]; // Get latest version
    
    if (latestVersion) {
      this.approveVersion(latestVersion.id);
    }
  }

  // Add prompt for changes (when maker sees checker comments)
  addPromptForChanges(sectionId: string) {
    // Select the section first
    this.selectSectionById(sectionId);
    
    // Get checker comments for this section
    const comments = this.getComments();
    const checkerComments = comments.filter(c => 
      c.author !== this.auth.currentUser?.name // Assume comments from others are from checkers
    );
    
    if (checkerComments.length > 0) {
      const latestComment = checkerComments[checkerComments.length - 1];
      this.currentPrompt += `\n\nChecker Feedback: ${latestComment.text}\n\nPlease address the above feedback in the content.`;
    }
    
    // Enable prompt editing
    this.promptEditable = true;
    
    // Show notification
    this.notifications.push('Prompt updated with checker feedback', 'info');
  }

  // Check if section has pending checker comments
  hasPendingComments(sectionId: string): boolean {
    if (!this.project) return false;
    
    const comments = this.projectService.getComments(this.project.id, sectionId);
    const checkerComments = comments.filter(c => 
      c.author !== this.auth.currentUser?.name // Assume comments from others are from checkers
    );
    
    // Check if there are checker comments after the latest version
    const versions = this.project.sectionVersions?.[sectionId] || [];
    const latestVersion = versions[versions.length - 1];
    
    if (!latestVersion) return checkerComments.length > 0;
    
    return checkerComments.some(c => 
      new Date(c.timestamp) > new Date(latestVersion.createdAt)
    );
  }



  // Show/hide submit modal
  openSubmitModal() {
    this.showSubmitModal = true;
  }

  closeSubmitModal() {
    this.showSubmitModal = false;
  }

  // Approve current section (for Checker top-level button)
  approveCurrentSection() {
    if (!this.selectedSectionId || !this.isChecker() || !this.project) return;
    
    const versions = this.project.sectionVersions?.[this.selectedSectionId];
    if (!versions || versions.length === 0) return;
    
    // Approve the latest version
    const latestVersion = versions[versions.length - 1];
    latestVersion.approved = true;
    latestVersion.rejected = false;
    latestVersion.approvedBy = this.auth.currentUser?.name || 'Checker';
    latestVersion.approvedAt = new Date();
    
    // Add activity
    if (!this.project.activity) {
      this.project.activity = [];
    }
    this.project.activity.push({
      id: Date.now(),
      user: this.auth.currentUser?.name || 'Checker',
      action: 'Section Approved',
      details: `Approved section ${this.selectedSectionId}`,
      timestamp: new Date()
    });
    
    // Update project
    this.projectService.updateProject(this.project);
    
    this.notifications.push(`Section ${this.selectedSectionId} approved successfully!`, 'success');
  }

  // Download individual section
  downloadSection() {
    if (!this.selectedSection || !this.editorContent) return;
    
    const content = `# ${this.selectedSection.title}\n\n${this.editorContent}`;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.selectedSection.id}_${this.selectedSection.title.replace(/\s+/g, '_')}.md`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  // Sidebar Methods (same as project details)
  toggleHistoryView() {
    this.showHomeView = !this.showHomeView;
  }

  toggleSettingsSubmenu() {
    this.settingsSubmenuOpen = !this.settingsSubmenuOpen;
  }

  goToUserManagement() {
    this.settingsSubmenuOpen = false;
    this.router.navigate(['/settings/user-management']);
  }

  goToBrdTemplate() {
    this.settingsSubmenuOpen = false;
    this.router.navigate(['/settings/brd-template']);
  }

  // NAV
  goBack() {
    if (!this.project) { this.router.navigate(['/']); return; }
    this.router.navigate(['/project', this.project.id]);
  }
}

// small helper
function escapeHtml(str: string) {
  return str.replace(/[&<>"']/g, (m)=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"} as any)[m]);
}