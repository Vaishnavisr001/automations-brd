/**
 * Configuration Data Models
 * Used for User Management and BRD Template Configuration
 */

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'Admin' | 'Maker' | 'Checker' | 'Viewer';
  designation?: string;
  status: 'Active' | 'Inactive';
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TocParent {
  id: string;
  label: string;
  locked: boolean;
  children: TocChild[];
}

export interface TocChild {
  id: string;
  label: string;
  locked: boolean;
}

export interface PromptData {
  [key: string]: {
    locked: boolean;
    content: string;
  };
}

export interface TocStructure {
  parents: TocParent[];
}
