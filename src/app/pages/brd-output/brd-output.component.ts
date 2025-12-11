import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../../shared/header/header.component';
import { ProjectService } from '../../core/project.service';
import { Project, TocItem } from '../../core/models';

interface ChatMessage {
  id: number;
  user: string;
  role: 'Maker' | 'Checker';
  text: string;
  timestamp: Date;
}

@Component({
  selector: 'app-brd-output',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './brd-output.component.html'
})
export class BrdOutputComponent {
  project: Project | null = null;
  toc: TocItem[] = [];
  consolidatedSections: { id: string; label: string; content: string }[] = [];

  makerName = 'Unknown Maker';
  checkerName = 'Unknown Checker';

  // Chat
  chatMessages: ChatMessage[] = [];
  newMessageText = '';
  currentRole: 'Maker' | 'Checker' = 'Maker';
  currentUser = 'MakerUser';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService
  ) {}

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.project = this.projectService.getProject(id);
    this.toc = this.projectService.getToc();

    if (this.project) {
      const maker = this.project.members.find(m => m.role === 'Maker');
      const checker = this.project.members.find(m => m.role === 'Checker');
      this.makerName = maker ? maker.name : this.project.members[0]?.name ?? 'Maker';
      this.checkerName = checker ? checker.name : this.project.members[1]?.name ?? 'Checker';
    }

    // Try to read section contents from navigation state (Page 3 should forward this)
    const navState: any = window.history.state || {};
    const stateContent = navState.content as { [key: string]: string } | undefined;

    // Also try sessionStorage fallback key
    const sessKey = `brdContent:${id}`;
    const sessContentRaw = sessionStorage.getItem(sessKey);
    const sessContent = sessContentRaw ? JSON.parse(sessContentRaw) : undefined;

    // Build consolidatedSections from toc and available content
    this.consolidatedSections = this.toc.map(t => {
      const contentFromState = stateContent ? stateContent[t.id] : undefined;
      const contentFromSess = sessContent ? sessContent[t.id] : undefined;

      // choose state > session > placeholder  
      const content =
        contentFromState ??
        contentFromSess ??
        `**No content available for "${t.title || t.label}". Click Edit to open Authoring and create content for this section.**`;

      return { id: t.id, label: t.title || t.label || '', content };
    });

    // Initialize chat with an activity message if project has activity
    if (this.project && this.project.activity.length) {
      // add a few latest activity events to chat (optional)
      this.project.activity.slice(-5).forEach(act => {
        this.chatMessages.push({
          id: Math.floor(Math.random() * 1000000),
          user: act.user,
          role: act.user === 'Maker' ? 'Maker' : 'Checker',
          text: `${act.action}${act.details ? ' — ' + act.details : ''}`,
          timestamp: new Date(act.timestamp)
        });
      });
    }
  }

  /** Edit: go back to author page to change content */
  editBRD() {
    if (!this.project) return;
    this.router.navigate(['/project', this.project.id, 'author']);
  }

  /** Save consolidated BRD as "draft" in session storage and activity log */
  saveDraft() {
    if (!this.project) return;
    const id = this.project.id;
    const data: { [key: string]: string } = {};
    this.consolidatedSections.forEach(s => (data[s.id] = s.content));
    sessionStorage.setItem(`brdContent:${id}`, JSON.stringify(data));

    // add activity log
    this.project.activity.push({
      id: Math.random(),
      timestamp: new Date(),
      user: this.currentRole,
      action: 'Saved Draft',
      details: `Saved consolidated BRD (${new Date().toLocaleString()})`
    });

    alert('Draft saved locally (demo).');
  }

  /** Download BRD as .txt (demo). In a real app generate PDF/docx. */
  downloadBrd() {
    if (!this.project) return;

    const header = `BRD - ${this.project.name}\nProject ID: ${this.project.id}\nMaker: ${this.makerName}\nChecker: ${this.checkerName}\nGenerated: ${new Date().toLocaleString()}\n\n`;
    let body = '';

    this.consolidatedSections.forEach(s => {
      body += `${s.id} ${s.label}\n`;
      body += `${s.content}\n\n`;
    });

    const blob = new Blob([header + body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.project.name.replace(/\s+/g, '_')}_BRD.txt`;
    a.click();
    URL.revokeObjectURL(url);

    // Activity
    this.project.activity.push({
      id: Math.random(),
      timestamp: new Date(),
      user: this.currentRole,
      action: 'Downloaded BRD',
      details: `${a.download}`
    });
  }

  /** Send chat message (Maker or Checker) */
  sendMessage() {
    if (!this.newMessageText || !this.project) return;
    const msg: ChatMessage = {
      id: Math.floor(Math.random() * 10000000),
      user: this.currentRole === 'Maker' ? this.makerName : this.checkerName,
      role: this.currentRole,
      text: this.newMessageText,
      timestamp: new Date()
    };
    this.chatMessages.push(msg);

    // also append to project's activity log
    this.project.activity.push({
      id: Math.random(),
      timestamp: new Date(),
      user: this.currentRole,
      action: 'Chat Message',
      details: this.newMessageText
    });

    this.newMessageText = '';
  }

  /** Toggle role (simulate switching user for demo) */
  toggleRole() {
    this.currentRole = this.currentRole === 'Maker' ? 'Checker' : 'Maker';
  }
}
