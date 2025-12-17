import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProjectService } from '../../../core/project.service';
import { AuthService } from '../../../core/auth.service';
import { Member } from '../../../core/models';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-management.component.html',
  styleUrls: ['./user-management.component.scss']
})
export class UserManagementComponent implements OnInit {
  members: Member[] = [];
  filteredMembers: Member[] = [];
  searchTerm: string = '';
  showAddEditModal = false;
  showDeleteModal = false;
  editingMember: Member | null = null;
  memberToDelete: Member | null = null;

  // Form data for add/edit modal
  memberForm: Partial<Member> = {
    name: '',
    initials: '',
    role: 'Maker',
    designation: ''
  };

  constructor(
    private projectService: ProjectService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadMembers();
  }

  loadMembers() {
    this.members = this.projectService.getSettingsUsers();
    this.filterMembers();
  }

  filterMembers() {
    if (this.searchTerm.trim() === '') {
      this.filteredMembers = [...this.members];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredMembers = this.members.filter(member => 
        member.name.toLowerCase().includes(term) ||
        (member.designation && member.designation.toLowerCase().includes(term)) ||
        member.role.toLowerCase().includes(term)
      );
    }
  }

  onSearchChange() {
    this.filterMembers();
  }

  // Navigation
  goToHome() {
    this.router.navigate(['/']);
  }

  // Modal Management
  openAddMemberModal() {
    if (!this.canManageUsers()) return;
    
    this.editingMember = null;
    this.memberForm = {
      name: '',
      initials: '',
      role: 'Maker',
      designation: ''
    };
    this.showAddEditModal = true;
  }

  openEditMemberModal(member: Member) {
    if (!this.canManageUsers()) return;

    this.editingMember = member;
    this.memberForm = {
      name: member.name,
      initials: member.initials,
      role: member.role,
      designation: member.designation || ''
    };
    this.showAddEditModal = true;
  }

  closeAddEditModal() {
    this.editingMember = null;
    this.showAddEditModal = false;
  }

  onSubmitMember() {
    if (!this.validateMemberForm()) return;

    if (this.editingMember) {
      this.updateMember();
    } else {
      this.addMember();
    }
  }

  private addMember() {
    const newMember: Member = {
      id: Date.now(), // Simple ID generation
      name: this.memberForm.name!.trim(),
      initials: this.memberForm.initials!.trim(),
      role: this.memberForm.role!,
      designation: this.memberForm.designation?.trim() || undefined
    };
    
    this.members.push(newMember);
    this.saveMembers();
    this.loadMembers();
    this.closeAddEditModal();
  }

  private updateMember() {
    if (!this.editingMember) return;
    
    const index = this.members.findIndex(m => m.id === this.editingMember!.id);
    if (index !== -1) {
      this.members[index] = {
        ...this.editingMember,
        name: this.memberForm.name!.trim(),
        initials: this.memberForm.initials!.trim(),
        role: this.memberForm.role!,
        designation: this.memberForm.designation?.trim() || undefined
      };
      this.saveMembers();
      this.loadMembers();
      this.closeAddEditModal();
    }
  }

  openDeleteModal(member: Member) {
    if (!this.canManageUsers()) return;

    this.memberToDelete = member;
    this.showDeleteModal = true;
  }

  closeDeleteModal() {
    this.memberToDelete = null;
    this.showDeleteModal = false;
  }

  confirmDelete() {
    if (!this.memberToDelete) return;

    const index = this.members.findIndex(m => m.id === this.memberToDelete!.id);
    if (index !== -1) {
      this.members.splice(index, 1);
      this.saveMembers();
      this.loadMembers();
      this.closeDeleteModal();
    }
  }

  private saveMembers() {
    localStorage.setItem('automation_brd_users_v1', JSON.stringify(this.members));
  }

  // Form Validation
  validateMemberForm(): boolean {
    if (!this.memberForm.name?.trim()) {
      alert('Please enter a valid name');
      return false;
    }
    if (!this.memberForm.initials?.trim()) {
      alert('Please enter initials');
      return false;
    }
    return true;
  }

  // Role-based access control methods
  canManageUsers(): boolean {
    return this.authService.canManageUsers();
  }

  canEditUser(): boolean {
    const role = this.authService.currentRole;
    return role === 'Admin' || role === 'Maker';
  }

  getCurrentRole(): string {
    return this.authService.currentRole;
  }

  canDeleteUser(): boolean {
    return this.authService.currentRole === 'Admin';
  }

  getRoleBadgeClass(role: string): string {
    return `role-badge-${role.toLowerCase()}`;
  }

  getStatusBadgeClass(status?: string): string {
    return status === 'Active' ? 'status-active' : 'status-inactive';
  }

  trackByMemberId(index: number, member: Member): number {
    return member.id;
  }

  // Status methods for template (Members don't have status, so we'll assume Active)
  getMemberStatus(member: Member): string {
    return 'Active';
  }

  // Generate avatar initials
  getAvatarInitials(member: Member): string {
    return member.initials || member.name.split(' ').map(n => n[0]).join('').substr(0, 2).toUpperCase();
  }
}