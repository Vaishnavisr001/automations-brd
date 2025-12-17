import { Component, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HeaderComponent } from '../../shared/header/header.component';
import { ProjectService } from '../../core/project.service';
import { NotificationService } from '../../core/notification.service';
import { AuthService } from '../../core/auth.service';
import { Project, BrdSource, Member } from '../../core/models';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, RouterModule],
  templateUrl: './project-details.component.html',
  styleUrls: ['./project-details.component.css']
})
export class ProjectDetailsComponent {
  project: Project | null = null;
  selectedSourceId: number | null = null;

  // Add Member Modal
  showAddMemberModal = false;
  newMemberName = '';
  newMemberRole: Member['role'] = 'Maker';
  newMemberDesignation = '';

  // Member hover popup
  hoveredMember: Member | null = null;

  // Upload helpers: multiple file slots
  uploadFileMap: { [slotIndex: number]: File | null } = {};
  
  // Upload drawer
  showUploadDrawer = false;
  selectedFile: File | null = null;
  sourceName = '';
  dragOver = false;
  uploading = false;

  // Sidebar properties
  sidebarCollapsed = false;
  settingsSubmenuOpen = false;

  // Filter dropdown
  showFilterDropdown = false;
  filterStartDate = '';
  filterEndDate = '';

  // Property to toggle home view
  showHomeView = false;

  // Documents property for table and empty state
  documents: { name: string; uploadedBy: string; date: string }[] = [];

  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private notifications: NotificationService,
    private auth: AuthService
  ) {}

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.project = this.projectService.getProject(id);

    if (this.project && this.project.sources.length > 0) {
      this.selectedSourceId = this.project.sources[0].id;
    }

    // Initialize filter dates with current project dates
    if (this.project) {
      this.filterStartDate = this.formatDateForInput(this.project.startDate);
      this.filterEndDate = this.formatDateForInput(this.project.endDate);
    }
  }

  // Remaining days (aging) - Fixed calculation
  get daysLeft(): number {
    if (!this.project) return 0;

    const today = new Date();
    const end = new Date(this.project.endDate);

    const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    const diff = e.getTime() - t.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

    return days < 0 ? 0 : days;
  }

  // -----------------------------
  // MEMBER MANAGEMENT
  // -----------------------------
  openAddMemberModal() {
    this.newMemberName = '';
    this.newMemberRole = 'Maker';
    this.newMemberDesignation = '';
    this.showAddMemberModal = true;
  }

  closeAddMemberModal() {
    this.showAddMemberModal = false;
  }

  addMember() {
    if (!this.newMemberName.trim() || !this.project) return;

    const initials = this.computeInitials(this.newMemberName);

    const newMember: Member = {
      id: Math.floor(Math.random() * 1000000),
      name: this.newMemberName.trim(),
      initials,
      role: this.newMemberRole,
      designation: this.newMemberDesignation.trim() || undefined
    };

    // Save member to project + global Settings
    this.projectService.addMemberToProject(this.project.id, newMember);
    this.projectService.addUserToSettings(newMember);

    this.notifications.push(`Member ${newMember.name} added successfully`, 'success');

    this.closeAddMemberModal();
  }

  // Role-based access control
  get canEditProject(): boolean {
    const user = this.auth.currentUser;
    return user?.role === 'Maker';
  }

  get canViewSensitiveInfo(): boolean {
    const user = this.auth.currentUser;
    return user?.role === 'Checker' || user?.role === 'Maker';
  }

  computeInitials(name: string) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  // Source management helpers
  getSelectedSource() {
    return this.project?.sources.find(s => s.id === this.selectedSourceId) || null;
  }

  // Member hover popup methods
  showMemberInfo(member: Member) {
    this.hoveredMember = member;
  }

  hideMemberInfo() {
    this.hoveredMember = null;
  }

  // -----------------------------
  // FILE UPLOAD
  // -----------------------------
  onFileSelect(event: any, slotIndex: number) {
    const file: File | null = event.target.files?.[0] ?? null;
    this.uploadFileMap[slotIndex] = file;
  }

  // Navigate to Knowledge Base Screen
  navigateToKnowledgeBase(source: BrdSource) {
    this.router.navigate(['/knowledge-base'], { state: { source } });
  }

  uploadFromSlot(slotIndex: number) {
    if (!this.project) return;

    const file = this.uploadFileMap[slotIndex];
    if (!file) return;

    const newSource: BrdSource = {
      id: Math.floor(Math.random() * 1000000),
      name: file.name,
      type: this.inferTypeFromFilename(file.name),
      uploadedAt: new Date(),
      url: URL.createObjectURL(file) // demo URL
    };

    this.projectService.addSourceToProject(this.project.id, newSource);

    // Set selected source to latest
    this.selectedSourceId = newSource.id;

    // Clear uploaded file
    this.uploadFileMap[slotIndex] = null;

    // Navigate to Knowledge Base Screen
    this.navigateToKnowledgeBase(newSource);
  }

  inferTypeFromFilename(name: string): 'Transcript' | 'Email' | 'PPT' | 'Notes' | 'Other' {
    const n = name.toLowerCase();
    if (n.endsWith('.pdf')) return 'Transcript';
    if (n.endsWith('.doc') || n.endsWith('.docx')) return 'Notes';
    if (n.endsWith('.ppt') || n.endsWith('.pptx')) return 'PPT';
    if (n.endsWith('.eml') || n.endsWith('.msg')) return 'Email';
    return 'Other';
  }

  addUploadSlot() {
    // find next empty numeric index
    const indexes = Object.keys(this.uploadFileMap).map(k => Number(k));
    let next = 0;
    while (indexes.includes(next)) {
      next++;
    }
    this.uploadFileMap[next] = null;
  }

  // -----------------------------
  // HELPER: return upload slot indexes
  // -----------------------------
  getUploadSlotIndexes(): number[] {
    const keys = Object.keys(this.uploadFileMap)
      .map(k => Number(k))
      .sort((a, b) => a - b);

    if (keys.length === 0) return [0]; // at least 1 upload slot visible
    return keys;
  }

  // -----------------------------
  // UPLOAD DRAWER
  // -----------------------------
  openUploadDrawer() {
    this.showUploadDrawer = true;
    this.selectedFile = null;
    this.sourceName = '';
    this.dragOver = false;
    this.uploading = false;
  }

  closeUploadDrawer() {
    this.showUploadDrawer = false;
    this.selectedFile = null;
    this.sourceName = '';
    this.dragOver = false;
    this.uploading = false;
  }

  // File selection methods
  onFileSelected(event: any) {
    const file: File | null = event.target.files?.[0] ?? null;
    if (file) {
      this.selectedFile = file;
      this.sourceName = '';
    }
  }

  clearSelectedFile() {
    this.selectedFile = null;
    this.sourceName = '';
  }

  // Drag and drop methods
  onDragEnter(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver = true;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    
    // Enable drop effect
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
    
    this.dragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    
    // Only hide drag over if we're actually leaving the drop zone
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = event.clientX;
    const y = event.clientY;
    
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      this.dragOver = false;
    }
  }

  onDragEnd(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      
      // Check file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain',
        'message/rfc822'
      ];
      
      const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.txt', '.eml', '.msg'];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
      
      if (allowedTypes.includes(file.type) || allowedExtensions.includes(fileExtension)) {
        this.selectedFile = file;
        this.sourceName = '';
        console.log('File selected via drag and drop:', file.name);
      } else {
        this.notifications.push('Unsupported file type. Please upload PDF, DOC, DOCX, PPT, PPTX, TXT, EML, or MSG files.', 'error');
      }
    }
  }

  // Trigger file input click
  triggerFileInput() {
    if (!this.selectedFile && this.fileInputRef) {
      this.fileInputRef.nativeElement.click();
    }
  }

  // File upload method
  uploadFile() {
    if (!this.project || !this.selectedFile) return;

    this.uploading = true;

    // Simulate upload delay
    setTimeout(() => {
      const fileName = this.sourceName.trim() || this.selectedFile!.name;

      const newSource: BrdSource = {
        id: Math.floor(Math.random() * 1000000),
        name: fileName,
        type: this.inferTypeFromFilename(this.selectedFile!.name),
        uploadedAt: new Date(),
        url: URL.createObjectURL(this.selectedFile!) // demo URL
      };

      this.projectService.addSourceToProject(this.project!.id, newSource);

      // Set selected source to latest
      this.selectedSourceId = newSource.id;

      // Add activity log
      this.project!.activity.push({
        id: Math.random(),
        timestamp: new Date(),
        user: this.auth.currentUser.name,
        action: 'Source Uploaded',
        details: `Added BRD source: ${fileName}`
      });

      this.projectService.updateProject(this.project!);

      this.notifications.push(`Source "${fileName}" uploaded successfully`, 'success');
      
      this.uploading = false;
      this.closeUploadDrawer();
    }, 1500);
  }

  // File size formatter
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // -----------------------------
  // TRACK BY FUNCTIONS
  // -----------------------------
  trackByActivityId(index: number, item: any): any {
    return item.id || index;
  }

  // -----------------------------
  // SOURCE MANAGEMENT
  // -----------------------------
  deleteSource(sourceId: number) {
    if (!this.project) return;
    
    if (confirm('Are you sure you want to delete this source? This action cannot be undone.')) {
      // Find the source to get its name for logging
      const sourceToDelete = this.project.sources.find(s => s.id === sourceId);
      const sourceName = sourceToDelete?.name || 'Unknown Source';
      
      // Remove from project sources
      this.project.sources = this.project.sources.filter(s => s.id !== sourceId);
      
      // Clear selection if deleted source was selected
      if (this.selectedSourceId === sourceId) {
        this.selectedSourceId = null;
      }
      
      // Add activity log directly to project
      this.project.activity.push({
        id: Math.random(),
        timestamp: new Date(),
        user: this.auth.currentUser.name,
        action: 'Source Deleted',
        details: `Removed BRD source: ${sourceName}`
      });
      
      // Save changes using the project service
      this.projectService.updateProject(this.project);
      
      // Show notification
      this.notifications.push('Source deleted successfully', 'success');
    }
  }

  viewSourceDocument(source: any) {
    // Open the source document in a new tab for viewing
    if (source.url) {
      window.open(source.url, '_blank');
    } else {
      this.notifications.push('Source document URL not available', 'error');
    }
  }

  // -----------------------------
  // HELPER FUNCTIONS
  // -----------------------------
  getActivityIcon(action: string): string {
    const iconMap: { [key: string]: string } = {
      'Project Created': 'add_circle',
      'Member Added': 'person_add',
      'Source Uploaded': 'cloud_upload',
      'Source Deleted': 'delete',
      'BRD Generated': 'description',
      'Status Updated': 'update',
      'Project Approved': 'check_circle',
      'Comments Added': 'comment'
    };
    return iconMap[action] || 'info';
  }

  // -----------------------------
  // NAVIGATION
  // -----------------------------
  goToAuthor() {
    if (!this.project) return;
    this.router.navigate(['/project', this.project.id, 'author']);
  }

  // Navigation methods
  goToHome() {
    this.router.navigate(['/home']);
  }

  goBack() {
    this.router.navigate(['/previous-page']); // Replace '/previous-page' with the actual route
  }

  // -----------------------------
  // UTILITY METHODS
  // -----------------------------
  getCurrentDate(): Date {
    return new Date();
  }

  trackByMemberId(index: number, member: Member): number {
    return member.id;
  }

  getProgressPercentage(): number {
    if (!this.project) return 0;
    
    const startTime = new Date(this.project.startDate).getTime();
    const endTime = new Date(this.project.endDate).getTime();
    const currentTime = new Date().getTime();
    
    if (currentTime < startTime) return 0;
    if (currentTime > endTime) return 100;
    
    const totalDuration = endTime - startTime;
    const elapsedDuration = currentTime - startTime;
    
    return Math.round((elapsedDuration / totalDuration) * 100);
  }

  formatDateForInput(date: Date | string | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  }

  getAbsoluteValue(num: number): number {
    return Math.abs(num);
  }

  // -----------------------------
  // SIDEBAR METHODS
  // -----------------------------
  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  goToHistory() {
    this.router.navigate(['/']);
  }

  goToSettings() {
    this.router.navigate(['/settings']);
  }

  // -----------------------------
  // FILTER METHODS
  // -----------------------------
  toggleFilterDropdown() {
    this.showFilterDropdown = !this.showFilterDropdown;
  }

  closeFilterDropdown() {
    this.showFilterDropdown = false;
  }

  applyFilters() {
    if (!this.project) return;
    
    // Apply the filter values to the project
    if (this.filterStartDate) {
      this.project.startDate = new Date(this.filterStartDate);
    }
    if (this.filterEndDate) {
      this.project.endDate = new Date(this.filterEndDate);
    }
    
    // Update the project in the service
    this.projectService.updateProject(this.project);
    
    // Show success notification
    this.notifications.push('Filters applied successfully', 'success');
    
    // Close the dropdown
    this.closeFilterDropdown();
  }

  resetFilters() {
    // Reset filter values to original project dates
    if (this.project) {
      this.filterStartDate = this.formatDateForInput(this.project.startDate);
      this.filterEndDate = this.formatDateForInput(this.project.endDate);
    }
    
    this.notifications.push('Filters reset to original values', 'info');
  }

  // Sidebar navigation methods
  toggleSettingsSubmenu() {
    this.settingsSubmenuOpen = !this.settingsSubmenuOpen;
  }

  goToUserManagement() {
    this.settingsSubmenuOpen = false;
    // Navigate to user management section of settings or a dedicated page
    this.router.navigate(['/settings'], { fragment: 'user-management' });
  }

  goToBrdTemplate() {
    this.settingsSubmenuOpen = false;
    // Navigate to BRD template section of settings or a dedicated page  
    this.router.navigate(['/settings'], { fragment: 'brd-template' });
  }

  toggleHistoryView() {
    // For project details, this could show project history
    this.showHomeView = !this.showHomeView;
  }
}
