import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HeaderComponent } from '../../shared/header/header.component';
import { UserManagementComponent } from './user-management/user-management.component';
import { BrdTemplateComponent } from './brd-template.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, UserManagementComponent, BrdTemplateComponent],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  activeTab: 'users' | 'template' = 'users';
  
  // Sidebar properties (same as landing page)
  sidebarCollapsed = false;
  settingsSubmenuOpen = false;
  
  constructor(private router: Router) {
    console.log('Settings component constructor called');
  }

  ngOnInit() {
    console.log('Settings component initialized successfully');
  }

  switchTab(tab: 'users' | 'template') {
    this.activeTab = tab;
    console.log('Switched to tab:', tab);
  }

  goBack() {
    console.log('Navigating back to projects');
    this.router.navigate(['/']);
  }

  // Sidebar navigation methods
  goToHome() {
    this.router.navigate(['/']);
  }

  toggleSettingsSubmenu() {
    this.settingsSubmenuOpen = !this.settingsSubmenuOpen;
  }

  // Placeholder methods to prevent template errors
  canAccessSettings(): boolean {
    return true;
  }

  hasNoAccess(): boolean {
    return false;
  }

  canManageUsers(): boolean {
    return true;
  }

  canEditUsers(): boolean {
    return true;
  }

  canDeleteUsers(): boolean {
    return true;
  }

  canManageTemplate(): boolean {
    return true;
  }

  canEditPrompts(): boolean {
    return true;
  }

  isReadOnlyAccess(): boolean {
    return false;
  }

  // Mock data properties for template
  users: any[] = [];
  filteredUsers: any[] = [];
  searchTerm: string = '';
  showUserModal: boolean = false;
  editingUser: any = null;
  userForm: any = {};
  
  tocSections: any[] = [];
  filteredSections: any[] = [];
  selectedSection: any = null;
  showAddSectionModal: boolean = false;
  sectionForm: any = {};
  templateSearchTerm: string = '';
  roles: string[] = ['Admin', 'Maker', 'Checker', 'Viewer'];

  // Placeholder methods for template
  onSearchChange() {
    console.log('Search changed');
  }

  onTemplateSearchChange() {
    console.log('Template search changed');
  }

  openAddUserModal() {
    console.log('Open add user modal');
  }

  openEditUserModal(user: any) {
    console.log('Open edit user modal');
  }

  closeUserModal() {
    console.log('Close user modal');
  }

  saveUser() {
    console.log('Save user');
  }

  deleteUser(user: any) {
    console.log('Delete user');
  }

  getUserInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  getRoleBadgeClass(role: string): string {
    return `role-badge-${role.toLowerCase()}`;
  }

  getStatusBadgeClass(status: string): string {
    return status === 'Active' ? 'status-active' : 'status-inactive';
  }

  trackByUserId(index: number, user: any): string {
    return user.id || index.toString();
  }

  trackBySectionId(index: number, section: any): string {
    return section.id || index.toString();
  }

  selectSection(section: any) {
    console.log('Select section');
  }

  toggleSection(sectionId: string) {
    console.log('Toggle section');
  }

  openAddSectionModal() {
    console.log('Open add section modal');
  }

  closeAddSectionModal() {
    console.log('Close add section modal');
  }

  saveSection() {
    console.log('Save section');
  }

  deleteSection(section: any) {
    console.log('Delete section');
  }

  updatePrompt() {
    console.log('Update prompt');
  }

  onSectionDrop(event: any) {
    console.log('Section drop');
  }

  getParentSections(): any[] {
    return [];
  }

  isPromptEditable(section: any): boolean {
    return true;
  }
}