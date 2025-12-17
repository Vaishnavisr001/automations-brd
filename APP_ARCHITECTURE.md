# BRD Automation Application - Complete Architecture & Data Flow

## 📋 Table of Contents
1. [Application Overview](#application-overview)
2. [Data Storage Architecture](#data-storage-architecture)
3. [Core Services](#core-services)
4. [Component Breakdown](#component-breakdown)
5. [Data Flow Diagrams](#data-flow-diagrams)
6. [User Roles & Permissions](#user-roles--permissions)

---

## 🎯 Application Overview

### Purpose
This is a **Business Requirements Document (BRD) Automation Tool** that helps teams:
- Create and manage BRD projects
- Upload source documents (transcripts, emails, PPTs)
- Generate BRD content using AI prompts
- Follow Maker-Checker workflow for approval
- Track versions and collaborate with comments
- Export consolidated BRD documents

### Tech Stack
- **Framework**: Angular 18 (Standalone Components)
- **Styling**: Tailwind CSS + Material Icons
- **Storage**: Browser LocalStorage (No backend server)
- **Drag & Drop**: Angular CDK
- **State Management**: Services with BehaviorSubject (RxJS)

---

## 💾 Data Storage Architecture

### LocalStorage Keys & Purpose

| Key | Data Type | Purpose | Size |
|-----|-----------|---------|------|
| `automation_brd_projects_v1` | `Project[]` | All projects with sources, members, versions, comments | Large |
| `automation_brd_toc_v1` | `TocItem[]` | Table of Contents template structure | Medium |
| `automation_brd_users_v1` | `Member[]` | Available users for team assignment | Small |
| `app_toc` | `TocStructure` | Settings page TOC configuration | Medium |
| `app_prompts` | `PromptData` | Default & custom prompts for sections | Medium |
| `app_users` | `User[]` | User management data | Small |
| `custom_brd_template` | `TocItem[]` | Customized BRD template | Medium |
| `app_notifications` | `InAppNotification[]` | Persistent notifications | Small |
| `brdContent:{id}` (session) | `{[sectionId]: content}` | Draft BRD content | Temporary |
| `currentUser` | `User` | Currently logged-in user | Tiny |

### Storage Hierarchy

```
LocalStorage
│
├── Projects Layer (automation_brd_projects_v1)
│   ├── Project[]
│   │   ├── id, name, status, dates
│   │   ├── members[] (Makers, Checkers, Viewers)
│   │   ├── sources[] (uploaded documents)
│   │   ├── activity[] (audit log)
│   │   ├── sectionVersions{} (AI-generated content per section)
│   │   └── comments{} (checker feedback per section)
│
├── Template Layer (automation_brd_toc_v1, custom_brd_template)
│   └── TocItem[]
│       ├── id (e.g., "1.5")
│       ├── title (e.g., "AS-IS Process")
│       ├── parentId (hierarchy)
│       ├── prompt (AI generation instructions)
│       └── isDefault (locked/editable flag)
│
├── Settings Layer (app_toc, app_prompts)
│   ├── TocStructure (parent-child hierarchy)
│   └── PromptData (section prompts with locked status)
│
└── User Layer (automation_brd_users_v1, app_users, currentUser)
    └── User[]
        ├── id, name, email
        ├── role (Maker/Checker/Viewer/Admin)
        └── designation, isActive
```

---

## 🔧 Core Services

### 1. **ProjectService** (`project.service.ts`)
**Location**: `src/app/core/project.service.ts`

**Purpose**: Manages all project-related data (CRUD operations)

**Key Methods**:
```typescript
// CRUD Operations
getProjects(): Project[]                    // Get all projects
getProject(id: number): Project | null     // Get single project
addProject(p: Project): void               // Create new project
updateProject(p: Project): void            // Update project
deleteProject(id: number): void            // Delete project

// Data Access
getToc(): TocItem[]                        // Get TOC template
getUsers(): Member[]                       // Get available users
```

**Data Stored**:
- ✅ **Projects**: Full project objects with all nested data
- ✅ **TOC Template**: Default BRD section structure
- ✅ **Users**: Team members for assignment
- ✅ **Section Versions**: AI-generated content per section
- ✅ **Comments**: Checker feedback per section
- ✅ **Activity Log**: Audit trail of all actions

**Storage Keys Used**:
- `automation_brd_projects_v1`
- `automation_brd_toc_v1`
- `automation_brd_users_v1`

---

### 2. **BrdTemplateService** (`brd-template.service.ts`)
**Location**: `src/app/core/brd-template.service.ts`

**Purpose**: Manages BRD template structure and prompts

**Key Methods**:
```typescript
loadTemplate(): Promise<void>              // Load from assets or localStorage
getToc(): TocItem[]                        // Get current TOC
saveToc(items: TocItem[]): void           // Save custom TOC
addSection(section: TocItem): void        // Add new section
deleteSection(id: string): void           // Remove section
updateSection(id, fields): void           // Modify section
```

**Default Template Sections** (Loaded from `assets/brd-template.json`):
```
1. Introduction
   1.1 Project Overview
   1.2 Project Scope
   1.3 Project Vision
   1.4 Project Goals & Objectives
   1.5 AS-IS Process
   1.6 TO-BE Process
   1.7 Abbreviation & Definitions
2. Requirements
   2.1 High Level System Flow
   2.2 Functional Requirements
```

**Data Stored**:
- ✅ **Default Prompts**: Pre-configured AI prompts for each section
- ✅ **Custom Sections**: User-added sections
- ✅ **Section Hierarchy**: Parent-child relationships

**Storage Keys Used**:
- `custom_brd_template`

---

### 3. **TocConfigService** (`toc-config.service.ts`)
**Location**: `src/app/core/toc-config.service.ts`

**Purpose**: Manages TOC configuration in Settings page

**Key Methods**:
```typescript
getTocStructure(): TocStructure           // Get TOC hierarchy
getPrompts(): PromptData                  // Get all prompts
getPromptById(id): {...}                  // Get single prompt
addChild(parentId, title, prompt): void   // Add child section
updatePrompt(id, content): void           // Update prompt
deleteChild(parentId, childId): void      // Remove section
```

**Data Structure**:
```typescript
TocStructure = {
  parents: [
    {
      id: "intro",
      label: "Introduction",
      locked: true,
      children: [
        { id: "intro_overview", label: "1. Project Overview", locked: false }
      ]
    }
  ]
}

PromptData = {
  "intro_overview": {
    locked: false,
    content: "Describe the project overview..."
  }
}
```

**Data Stored**:
- ✅ **TOC Hierarchy**: Parent-child structure with drag-drop support
- ✅ **Prompts**: Section-specific AI generation instructions
- ✅ **Lock Status**: Which sections are editable

**Storage Keys Used**:
- `app_toc`
- `app_prompts`

---

### 4. **AuthService** (`auth.service.ts`)
**Location**: `src/app/core/auth.service.ts`

**Purpose**: Manages user authentication and role-based access

**Key Methods**:
```typescript
getCurrentUser(): User | null             // Get logged-in user
login(user: User): void                   // Set current user
logout(): void                            // Clear current user
hasRole(role: Role): boolean              // Check user permissions
```

**Roles**:
- **Maker**: Creates BRD content, submits for review
- **Checker**: Reviews content, approves/rejects, adds comments
- **Viewer**: Read-only access
- **Admin**: Full access to settings

**Data Stored**:
- ✅ **Current User**: Active session user

**Storage Keys Used**:
- `currentUser`

---

### 5. **NotificationService** (`notification.service.ts`)
**Location**: `src/app/core/notification.service.ts`

**Purpose**: Toast notifications and persistent alerts

**Key Methods**:
```typescript
push(message, type, ttl?): void           // Show toast notification
getAll(): InAppNotification[]             // Get all notifications
markRead(id): void                        // Mark as read
clear(): void                             // Clear all
```

**Data Stored**:
- ✅ **Notifications**: Persistent notification history

**Storage Keys Used**:
- `app_notifications`

---

### 6. **UserManagementService** (`user-management.service.ts`)
**Location**: `src/app/core/user-management.service.ts`

**Purpose**: Manages user accounts in Settings

**Key Methods**:
```typescript
getUsers(): User[]                        // Get all users
addUser(user): User                       // Create user
updateUser(id, updates): void             // Edit user
deleteUser(id): void                      // Remove user
```

**Data Stored**:
- ✅ **Users**: User accounts with roles and designations

**Storage Keys Used**:
- `app_users`

---

## 🧩 Component Breakdown

### 1. **Landing Page** (`landing-page.component.ts`)
**Route**: `/`

**Purpose**: Project dashboard - view, create, delete projects

**Features**:
- Display all projects in cards
- Filter by status (Not Started, In Progress, Completed)
- Search projects
- Create new project modal
- Delete project with confirmation

**Data Used**:
- **Read**: `ProjectService.getProjects()`
- **Write**: `ProjectService.addProject()`, `ProjectService.deleteProject()`

**LocalStorage Interaction**:
- Loads from: `automation_brd_projects_v1`
- Saves to: `automation_brd_projects_v1`

---

### 2. **Project Details** (`project-details.component.ts`)
**Route**: `/project/:id`

**Purpose**: View/edit project info, manage team & sources

**Features**:
- **Project Info**: Name, ID, status, dates
- **Team Management**: Add/remove makers, checkers, viewers
- **Source Documents**: Upload transcripts, emails, PPTs
- **Activity Log**: Audit trail of all actions
- **Date Filter**: Filter activities by date range

**Data Used**:
- **Read**: `ProjectService.getProject(id)`
- **Write**: `ProjectService.updateProject()`

**Data Flow**:
```
User Action → Component Method → ProjectService.updateProject() 
→ localStorage.setItem('automation_brd_projects_v1')
```

**Key Data Stored**:
```typescript
project: {
  members: [
    { id: 1, name: "John Doe", role: "Maker", designation: "BA" }
  ],
  sources: [
    { id: 1, name: "Interview.pdf", type: "Transcript", uploadedAt: Date }
  ],
  activity: [
    { id: 1, timestamp: Date, user: "John", action: "Source Added" }
  ]
}
```

**LocalStorage Interaction**:
- Loads from: `automation_brd_projects_v1`
- Saves to: `automation_brd_projects_v1`

---

### 3. **BRD Author** (`brd-author.component.ts`)
**Route**: `/project/:id/author`

**Purpose**: Main authoring interface - generate BRD content with AI

**Features**:
- **TOC Sidebar** (Left):
  - Hierarchical section list
  - Search sections
  - Expand/collapse parent sections
  - Status indicators (versions, approval status)
  - Maker actions (Submit for Review)
  - Consolidate & Download button

- **Editor Panel** (Center):
  - Section title display
  - Chat/Download buttons
  - Knowledge Base Prompt (editable/locked)
  - Generate/Regenerate/Save as Version buttons
  - Version dropdown with history
  - Rich text editor for content

- **Chat Drawer** (Right, toggleable):
  - AI Chat (Maker only)
  - Comments from Checker
  - Approve/Reject buttons (Checker only)

**Key Methods**:
```typescript
// Content Generation
generateContent(): Promise<void>          // AI generates content
saveEditedContentAsVersion(): void        // Save manual edits

// Version Management
loadVersionsForSection(sectionId): void   // Load version history
selectVersion(index): void                // View specific version
openRedline(v1, v2): void                // Compare versions

// Maker-Checker Workflow
openSubmitModal(): void                   // Submit all for review
approveCurrentSection(): void             // Checker approves
rejectWithComment(): void                 // Checker rejects

// AI Chat
sendAiPrompt(): void                      // Send prompt to AI
```

**Data Flow - Content Generation**:
```
1. User clicks "Generate"
2. generateContent() method called
3. Reads currentPrompt and selectedSection
4. Simulates AI API call (900ms delay)
5. Creates new SectionVersion object:
   {
     id: 'v' + Date.now(),
     sectionId: selectedSectionId,
     prompt: currentPrompt,
     content: generatedContent,
     author: currentUser.name,
     createdAt: new Date(),
     approved: false
   }
6. Adds to project.sectionVersions[sectionId]
7. Adds activity log entry
8. ProjectService.updateProject()
9. Saves to localStorage
```

**Data Stored in Project Object**:
```typescript
project: {
  currentSectionId: "1.5",               // Last edited section
  sectionVersions: {
    "1.5": [                             // Section ID as key
      {
        id: "v1702345678",
        sectionId: "1.5",
        prompt: "Describe AS-IS process...",
        content: "Generated content here...",
        author: "John Doe",
        createdAt: Date,
        approved: false
      },
      // More versions...
    ]
  },
  comments: {
    "1.5": [                             // Checker comments
      {
        id: "c1",
        author: "Jane Smith",
        text: "Please add more details",
        timestamp: Date
      }
    ]
  }
}
```

**LocalStorage Interaction**:
- Loads from: `automation_brd_projects_v1`, `custom_brd_template`
- Saves to: `automation_brd_projects_v1`

---

### 4. **Settings** (`settings.component.ts`)
**Route**: `/settings`

**Purpose**: Configure BRD template and manage users

**Tabs**:
1. **TOC Configuration**
   - View parent-child hierarchy
   - Search sections
   - Drag & drop to reorder
   - Add/edit/delete sections
   - Edit prompts (if not locked)

2. **User Management**
   - Add/edit/delete users
   - Set roles (Maker/Checker/Viewer/Admin)
   - Manage designations

**Key Methods**:
```typescript
// TOC Management
addSection(): void                        // Add new child section
editSection(id): void                     // Modify section
deleteSection(parentId, childId): void    // Remove section
updatePrompt(id, content): void           // Change prompt

// Drag & Drop
dropParent(event): void                   // Reorder parents
dropChild(event): void                    // Reorder children

// User Management
addUser(user): void                       // Create user
editUser(id, data): void                  // Update user
deleteUser(id): void                      // Remove user
```

**Data Flow - Add Section**:
```
1. User fills form (parent, title, prompt)
2. Click "Add Section"
3. TocConfigService.addChild()
4. Generates unique ID
5. Creates TocChild object
6. Adds to parent.children[]
7. Adds prompt to promptsData{}
8. Saves to localStorage ('app_toc', 'app_prompts')
```

**LocalStorage Interaction**:
- Loads from: `app_toc`, `app_prompts`, `app_users`
- Saves to: `app_toc`, `app_prompts`, `app_users`

---

### 5. **BRD Output** (`brd-output.component.ts`)
**Route**: `/project/:id/output`

**Purpose**: Preview consolidated BRD document

**Features**:
- View all sections with latest approved content
- Edit button (navigate back to author)
- Save Draft (to sessionStorage)
- Activity timeline

**Data Used**:
- Reads: `project.sectionVersions` (approved versions only)
- Session: `brdContent:{id}` for draft

**LocalStorage Interaction**:
- Loads from: `automation_brd_projects_v1`
- Saves to: `sessionStorage.brdContent:{id}` (temporary)

---

## 🔄 Data Flow Diagrams

### Workflow 1: Project Creation
```
Landing Page Component
    ↓
[User clicks "New Project"]
    ↓
Fill Form (name, dates, team, sources)
    ↓
ProjectService.addProject(newProject)
    ↓
projects.push(newProject)
    ↓
localStorage.setItem('automation_brd_projects_v1', JSON.stringify(projects))
    ↓
Navigate to /project/:id
```

---

### Workflow 2: Content Generation (Maker)
```
BRD Author Component
    ↓
[User selects section from TOC]
    ↓
selectSectionById(sectionId)
    ↓
Load section details and prompt from BrdTemplateService
    ↓
[User clicks "Generate"]
    ↓
generateContent()
    ↓
Call AI API (simulated) with currentPrompt
    ↓
Create SectionVersion object
    ↓
project.sectionVersions[sectionId].push(version)
    ↓
project.activity.push(activityLog)
    ↓
ProjectService.updateProject(project)
    ↓
localStorage.setItem('automation_brd_projects_v1', JSON.stringify(projects))
    ↓
Display generated content in editor
```

---

### Workflow 3: Review & Approval (Checker)
```
BRD Author Component (Checker Role)
    ↓
[User views section]
    ↓
Click "Approve" button
    ↓
approveCurrentSection()
    ↓
Find latest version in project.sectionVersions[sectionId]
    ↓
Set version.approved = true
Set version.approvedBy = currentUser.name
Set version.approvedAt = new Date()
    ↓
project.activity.push({action: 'Section Approved'})
    ↓
ProjectService.updateProject(project)
    ↓
localStorage.setItem('automation_brd_projects_v1', JSON.stringify(projects))
    ↓
Show success notification
```

**OR - Rejection Flow**:
```
[User clicks "Reject"]
    ↓
Opens comment modal
    ↓
User types feedback
    ↓
project.comments[sectionId].push(comment)
    ↓
version.rejected = true
version.rejectionReason = comment
    ↓
ProjectService.updateProject(project)
    ↓
localStorage save
    ↓
Notification sent to Maker
```

---

### Workflow 4: Settings - Add Custom Section
```
Settings Component
    ↓
[User clicks "Add Section"]
    ↓
Fill form: Parent, Title, Prompt
    ↓
TocConfigService.addChild(parentId, title, prompt)
    ↓
Generate unique ID (e.g., "custom_section_1702345678")
    ↓
Create TocChild object
    ↓
parent.children.push(newChild)
    ↓
promptsData[newId] = {locked: false, content: prompt}
    ↓
localStorage.setItem('app_toc', JSON.stringify(tocStructure))
localStorage.setItem('app_prompts', JSON.stringify(promptsData))
    ↓
Refresh TOC display
    ↓
Success notification
```

---

## 👥 User Roles & Permissions

### Role Matrix

| Feature | Maker | Checker | Viewer | Admin |
|---------|-------|---------|--------|-------|
| View Projects | ✅ | ✅ | ✅ | ✅ |
| Create Project | ✅ | ✅ | ❌ | ✅ |
| Edit Project Info | ✅ | ✅ | ❌ | ✅ |
| Upload Sources | ✅ | ✅ | ❌ | ✅ |
| Generate Content | ✅ | ❌ | ❌ | ✅ |
| Edit Prompts (non-default) | ✅ | ❌ | ❌ | ✅ |
| Submit for Review | ✅ | ❌ | ❌ | ✅ |
| Approve/Reject | ❌ | ✅ | ❌ | ✅ |
| Add Comments | ❌ | ✅ | ❌ | ✅ |
| AI Chat | ✅ | ❌ | ❌ | ✅ |
| Settings Access | ❌ | ❌ | ❌ | ✅ |
| Manage Users | ❌ | ❌ | ❌ | ✅ |
| Configure TOC | ❌ | ❌ | ❌ | ✅ |

---

## 📊 Data Models

### Complete Type Definitions

```typescript
// User & Authentication
interface User {
  id: number;
  name: string;
  role: 'Maker' | 'Checker' | 'Viewer' | 'Admin';
  designation?: string;
  email?: string;
  isActive?: boolean;
  createdAt?: Date;
}

// Project Structure
interface Project {
  id: number;
  name: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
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

// Content Versions
interface SectionVersion {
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

// TOC Structure
interface TocItem {
  id: string;              // e.g., "1.5"
  title: string;           // e.g., "AS-IS Process"
  parentId: string | null;
  prompt: string;
  isDefault?: boolean;     // Locked from editing
}

// Comments
interface CommentItem {
  id: string;
  author: string;
  text: string;
  timestamp: Date;
}

// Activity Log
interface ActivityLogEntry {
  id: number;
  timestamp: Date;
  user: string;
  action: string;
  details?: string;
}
```

---

## 🔍 Key Storage Patterns

### Pattern 1: Nested Data in Projects
All project-related data is stored hierarchically:
```
Project Object
  ├── Basic Info (name, dates, status)
  ├── members[] (team assignments)
  ├── sources[] (uploaded files)
  ├── activity[] (audit log)
  ├── sectionVersions{} (content by section)
  └── comments{} (feedback by section)
```

**Why?** Single source of truth, atomic updates, easy backups

---

### Pattern 2: Separate Template Storage
TOC template stored separately from projects:
```
app_toc (structure) + app_prompts (content)
```

**Why?** Shared across all projects, admin-only management

---

### Pattern 3: Session vs Persistent
- **LocalStorage**: Permanent data (projects, settings)
- **SessionStorage**: Temporary drafts (`brdContent:{id}`)

**Why?** Draft content doesn't pollute permanent storage

---

## 🚀 Initialization Flow

### On App Startup:
```
1. Angular Bootstrap
    ↓
2. Services Initialize (constructor)
    ↓
3. Check localStorage for existing data
    ↓
4. If exists: Load from storage
   If not: Create seed data
    ↓
5. Emit to BehaviorSubjects (RxJS)
    ↓
6. Components subscribe and render
```

### Seed Data Created:
- **Projects**: 1 sample project "Web Portal Enhancement"
- **Users**: Default Maker, Checker, Viewer
- **TOC**: 14 default sections (1.1-2.2)
- **Prompts**: Pre-configured for each section

---

## 📝 Summary

### Data Storage Locations:

| Data Type | Service | LocalStorage Key | Component Usage |
|-----------|---------|------------------|-----------------|
| **Projects** | ProjectService | `automation_brd_projects_v1` | Landing, Details, Author, Output |
| **TOC Template** | BrdTemplateService | `custom_brd_template` | Author, Settings |
| **Default TOC** | ProjectService | `automation_brd_toc_v1` | Author (initialization) |
| **Settings TOC** | TocConfigService | `app_toc`, `app_prompts` | Settings |
| **Users** | UserManagementService | `app_users` | Settings |
| **Current User** | AuthService | `currentUser` | All (role-based access) |
| **Notifications** | NotificationService | `app_notifications` | All (toast alerts) |

### Key Insights:

1. **No Backend**: Everything stored in browser localStorage
2. **Single Project Object**: All project data nested in one structure
3. **Version Control**: Full history of content changes preserved
4. **Maker-Checker Workflow**: Approval states tracked per section
5. **AI Integration Ready**: Prompts structured for easy AI API integration
6. **Audit Trail**: Complete activity log for compliance
7. **Role-Based Access**: Permissions enforced in components

---

## 🎓 How to Trace Any Feature:

**Example: "Where are Checker comments stored?"**

1. **Data Model**: `CommentItem` in `models.ts`
2. **Storage**: `project.comments[sectionId]` array
3. **Service**: `ProjectService.updateProject()`
4. **Component**: `brd-author.component.ts`
5. **Method**: `addComment()` → adds to array → saves project
6. **LocalStorage Key**: `automation_brd_projects_v1`

**Example: "Where are default prompts stored?"**

1. **Initial Load**: `assets/brd-template.json`
2. **Service**: `BrdTemplateService.loadTemplate()`
3. **Fallback**: Hard-coded in service if assets fail
4. **Custom**: `localStorage.custom_brd_template`
5. **Settings**: `TocConfigService` → `app_prompts`

---

## 📞 Need More Details?

Ask about:
- Specific component internals
- Data synchronization between services
- Adding new features (where to start)
- Migration to backend API
- Security & data validation

This document serves as your **complete technical reference** for the BRD Automation application! 🎉
