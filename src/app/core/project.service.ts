import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Project, TocItem, Member, BrdSource, ActivityLogEntry, SectionComment } from './models';

const LS_PROJECTS = 'automation_brd_projects_v1';
const LS_USERS = 'automation_brd_users_v1';
const LS_TOC = 'automation_brd_toc_v1';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private projects: Project[] = [];
  private settingsUsers: Member[] = [];
  private toc: TocItem[] = [];
  private isBrowser: boolean;

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (!this.isBrowser) {
      this.initializeDefaultData();
      return;
    }

    const projectsRaw = localStorage.getItem(LS_PROJECTS);
    const usersRaw = localStorage.getItem(LS_USERS);
    const tocRaw = localStorage.getItem(LS_TOC);

    if (projectsRaw) this.projects = JSON.parse(projectsRaw, this.dateReviver);
    else {
      this.initializeDefaultData();
    }

    if (usersRaw) this.settingsUsers = JSON.parse(usersRaw);
    else this.settingsUsers = this.projects.flatMap(p => p.members); // seed

    if (tocRaw) this.toc = JSON.parse(tocRaw);
    else {
      this.initializeDefaultToc();
    }
  }

  private dateReviver(key: string, value: any) {
    // revive ISO dates to Date objects
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/.test(value)) {
      return new Date(value);
    }
    return value;
  }

  private initializeDefaultData() {
    this.projects = [{
      id: 1,
      name: 'Loan Origination Automation',
      status: 'In Progress',
      submissionStatus: 'Draft',
      startDate: new Date('2025-12-01'),
      endDate: new Date('2025-12-20'),
      members: [
        { id: 1, name: 'Vaishnavi SR', initials: 'VS', role: 'Maker', designation: 'BA' },
        { id: 2, name: 'Shilpa Menon', initials: 'SM', role: 'Checker', designation: 'QA' }
      ],
      sources: [],
      activity: []
    }];
  }

  private initializeDefaultToc() {
    this.toc = [
      { id: '1', title: 'Introduction', label: 'Introduction', parentId: null, prompt: '', status: 'Pending' },
      { id: '1.1', title: 'Scope of the Project', label: 'Scope of the Project', parentId: '1', prompt: '', status: 'Pending' },
      { id: '1.2', title: 'Purpose', label: 'Purpose', parentId: '1', prompt: '', status: 'Pending' },
      { id: '1.3', title: 'Stakeholders', label: 'Stakeholders', parentId: '1', prompt: '', status: 'Pending' },
      { id: '1.4', title: 'Overview', label: 'Overview', parentId: '1', prompt: '', status: 'Pending' },
      { id: '1.5', title: 'AS-IS Process', label: 'AS-IS Process', parentId: '1', prompt: '', status: 'Pending' },
      { id: '1.6', title: 'TO-BE Process', label: 'TO-BE Process', parentId: '1', prompt: '', status: 'Pending' },
      { id: '1.7', title: 'Abbreviation & Definitions', label: 'Abbreviation & Definitions', parentId: '1', prompt: '', status: 'Pending' },
      { id: '2', title: 'Requirements', label: 'Requirements', parentId: null, prompt: '', status: 'Pending' },
      { id: '2.1', title: 'High Level System Flow', label: 'High Level System Flow', parentId: '2', prompt: '', status: 'Pending' },
      { id: '2.2', title: 'Functional Requirements', label: 'Functional Requirements', parentId: '2', prompt: '', status: 'Pending' },
    ];
  }

  private save() {
    if (!this.isBrowser) return;
    localStorage.setItem(LS_PROJECTS, JSON.stringify(this.projects));
    localStorage.setItem(LS_USERS, JSON.stringify(this.settingsUsers));
    localStorage.setItem(LS_TOC, JSON.stringify(this.toc));
  }

  // user convenience methods
  getUserNames(): string[] {
    return Array.from(new Set(this.settingsUsers.map(u => u.name)));
  }

  getUserRoles(): string[] {
    return Array.from(new Set(this.settingsUsers.map(u => u.role)));
  }

  getDesignations(): string[] {
    return Array.from(new Set(this.settingsUsers.filter(u => u.designation).map(u => u.designation!)));
  }

  // project APIs
  getProjects() { return this.projects; }
  getProject(id: number) { return this.projects.find(p => p.id === id) || null; }

  addProject(p: Project) {
    this.projects.push(p);
    this.save();
  }

  updateProject(p: Project) {
    const i = this.projects.findIndex(x => x.id === p.id);
    if (i >= 0) this.projects[i] = p;
    this.save();
  }

  // members / users
  getSettingsUsers(): Member[] { return this.settingsUsers; }
  addUserToSettings(user: Member) {
    const exists = this.settingsUsers.find(u => u.name.toLowerCase() === user.name.toLowerCase());
    if (!exists) this.settingsUsers.push(user);
    this.save();
  }

  addMemberToProject(projectId: number, member: Member) {
    const proj = this.getProject(projectId);
    if (!proj) return;
    const exists = proj.members.find(m => m.name.toLowerCase() === member.name.toLowerCase());
    if (!exists) {
      proj.members.push(member);
      proj.activity.push({
        id: Math.random(),
        timestamp: new Date(),
        user: member.name,
        action: 'Added Member',
        details: `${member.name} (${member.role}${member.designation ? ' — ' + member.designation : ''})`
      });
      this.save();
    }
  }

  addSourceToProject(projectId: number, source: BrdSource) {
    const proj = this.getProject(projectId);
    if (!proj) return;
    proj.sources.push(source);
    proj.activity.push({
      id: Math.random(),
      timestamp: new Date(),
      user: 'Uploader',
      action: 'Uploaded Source',
      details: source.name
    });
    this.save();
  }

  // TOC APIs
  getToc() { return this.toc; }
  updateTocStatus(id: string, status: TocItem['status']) {
    const it = this.toc.find(t => t.id === id);
    if (it) it.status = status;
    this.save();
  }

  addTocItem(item: TocItem) {
    this.toc.push(item);
    this.save();
  }

  updateTocLabel(id: string, label: string) {
    const it = this.toc.find(t => t.id === id);
    if (it) it.label = label;
    this.save();
  }

  removeTocItem(id: string) {
    this.toc = this.toc.filter(t => t.id !== id);
    this.save();
  }

  // Reorder TOC: accepts new ordered array of TocItem and saves
  updateTocOrder(newToc: TocItem[]) {
    this.toc = newToc;
    this.save();
  }

  // Simulate sending notification email (adds activity + uses NotificationService in UI)
  simulateSendNotification(projectId: number, to: string, subject: string, body: string) {
    const proj = this.getProject(projectId);
    if (!proj) return;
    proj.activity.push({
      id: Math.random(),
      timestamp: new Date(),
      user: 'System',
      action: 'Sent Notification',
      details: `${subject} → ${to}`
    });
    this.save();
  }

  // store versions per project in-memory + persisted via save()
  /**
   * SectionVersion = {
   *   version: number, prompt: string, content: string, timestamp: Date, actor: string
   * }
   */
  addSectionVersion(projectId: number, sectionId: string, prompt: string, content: string, actor = 'Maker') {
    const proj = this.getProject(projectId);
    if (!proj) return;

    // ensure storage
    if (!(proj as any)._versions) (proj as any)._versions = {};
    const versionsObj = (proj as any)._versions as Record<string, any[]>;
    if (!versionsObj[sectionId]) versionsObj[sectionId] = [];

    const nextVersion = versionsObj[sectionId].length + 1;
    const ver = {
      version: nextVersion,
      prompt,
      content,
      timestamp: new Date(),
      actor
    };
    versionsObj[sectionId].push(ver);

    // activity log
    proj.activity.push({
      id: Math.random(),
      timestamp: new Date(),
      user: actor,
      action: 'Generated Section Version',
      details: `${sectionId} v${nextVersion}`
    });

    this.save();
  }

  getSectionVersions(projectId: number, sectionId: string) {
    const proj = this.getProject(projectId);
    if (!proj) return [];
    const versionsObj = (proj as any)._versions as Record<string, any[]> | undefined;
    if (!versionsObj) return [];
    return versionsObj[sectionId] || [];
  }

  // optional: get latest content for a section
  getLatestSectionContent(projectId: number, sectionId: string) {
    const v = this.getSectionVersions(projectId, sectionId);
    if (!v.length) return null;
    return v[v.length - 1];
  }

  // Comment management methods
  addSectionComment(comment: SectionComment) {
    const proj = this.getProject(comment.projectId);
    if (!proj) return;

    // ensure storage for comments
    if (!(proj as any)._comments) (proj as any)._comments = [];
    const commentsArray = (proj as any)._comments as SectionComment[];
    
    commentsArray.push(comment);
    this.save();
  }

  getSectionComments(projectId: number, sectionId: string): SectionComment[] {
    const proj = this.getProject(projectId);
    if (!proj) return [];
    
    const commentsArray = (proj as any)._comments as SectionComment[] | undefined;
    if (!commentsArray) return [];
    
    return commentsArray.filter(comment => 
      comment.sectionId === sectionId && !comment.resolved
    ).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  markCommentResolved(projectId: number, commentId: number) {
    const proj = this.getProject(projectId);
    if (!proj) return;
    
    const commentsArray = (proj as any)._comments as SectionComment[] | undefined;
    if (!commentsArray) return;
    
    const comment = commentsArray.find(c => c.id === commentId);
    if (comment) {
      comment.resolved = true;
      this.save();
    }
  }

  // Additional methods for BRD author component
  getAllProjects(): Project[] {
    return this.projects;
  }

  saveAll(projects: Project[]) {
    this.projects = projects;
    this.save();
  }

  // add comment to a section
  addComment(projectId: number, sectionId: string, author: string, text: string) {
    const p = this.getProject(projectId);
    if (!p) return;
    p.comments = p.comments || {};
    p.comments[sectionId] = p.comments[sectionId] || [];
    p.comments[sectionId].push({
      id: 'c' + Date.now(),
      author,
      text,
      timestamp: new Date()
    });
    this.save();
  }

  getComments(projectId: number, sectionId: string) {
    const p = this.getProject(projectId);
    return (p && p.comments && p.comments[sectionId]) ? p.comments[sectionId] : [];
  }

  // utility: return boolean whether every section in provided toc has an approved version
  allSectionsApproved(projectId: number, toc: { id: string }[]) {
    const p = this.getProject(projectId);
    if (!p) return false;
    for (const item of toc) {
      const versions = (p.sectionVersions && p.sectionVersions[item.id]) || [];
      const hasApproved = versions.some((v: any) => v.approved);
      if (!hasApproved) return false;
    }
    return true;
  }

  // consolidate approved versions into a single MD string (in TOC order)
  buildConsolidatedMarkdown(projectId: number, toc: { id: string, title: string }[]) {
    const p = this.getProject(projectId);
    if (!p) return '';
    let md = `# ${p.name}\n\n_Consolidated BRD generated on ${new Date().toLocaleString()}_\n\n`;
    for (const item of toc) {
      const versions = (p.sectionVersions && p.sectionVersions[item.id]) || [];
      // pick latest approved
      const approved = versions.filter((v: any) => v.approved);
      if (approved.length === 0) continue;
      approved.sort((a,b) => +new Date(a.createdAt) - +new Date(b.createdAt));
      const chosen = approved[approved.length - 1];
      md += `## ${item.id} ${item.title}\n\n${chosen.content}\n\n`;
    }
    return md;
  }
}
