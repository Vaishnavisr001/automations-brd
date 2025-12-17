export type Role = 'Maker' | 'Checker' | 'Viewer' | 'Admin';

export interface User {
  id: string;
  name: string;
  role: Role;
  designation?: string;
  email: string;
  status: 'Active' | 'Inactive';
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Member {
  id: number;
  name: string;
  initials: string;
  role: 'Maker' | 'Checker' | 'Viewer';
  designation?: string; // new optional field (e.g. Business Analyst, Developer)
}

export interface BrdSource {
  id: number;
  name: string;
  type: 'Transcript' | 'Email' | 'PPT' | 'Notes' | 'Other';
  url?: string;
  uploadedAt: Date;
}

export type ProjectStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface ActivityLogEntry {
  id: number;
  timestamp: Date;
  user: string;
  action: string;
  details?: string;
}

export interface CommentItem {
  id: string;
  author: string;
  text: string;
  timestamp: Date;
}

export interface Project {
  id: number;
  name: string;
  status: ProjectStatus;
  submissionStatus?: 'Draft' | 'Submitted' | 'Approved' | 'Needs Revision';
  startDate: Date;
  endDate: Date;
  members: Member[];
  sources: BrdSource[];
  activity: ActivityLogEntry[];
  currentSectionId?: string;
  sectionVersions?: { [sectionId: string]: SectionVersion[] };
  comments?: { [sectionId: string]: CommentItem[] };
  submittedAt?: Date;
  submittedBy?: string;
}

export interface TocItem {
  id: string;             // e.g. "1" or "1.1"
  title: string;
  parentId: string | null;
  prompt: string;
  isDefault?: boolean;    // true => part of default template (non-editable by Maker)
  // Legacy fields for compatibility
  label?: string;
  status?: 'Pending' | 'In Review' | 'Approved';
}

export interface SectionComment {
  id: number;
  sectionId: string;
  projectId: number;
  type: 'revision' | 'suggestion' | 'clarification';
  priority: 'low' | 'medium' | 'high';
  text: string;
  author: string;
  role: 'Maker' | 'Checker';
  timestamp: Date;
  resolved?: boolean;
}

export interface SectionVersion {
  id: string;
  sectionId: string;
  prompt: string;
  content: string;
  author: string;
  createdAt: Date;
  approved: boolean;
  approvedBy?: string;
  approvedAt?: Date;
  rejected?: boolean;
  rejectedBy?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
}
