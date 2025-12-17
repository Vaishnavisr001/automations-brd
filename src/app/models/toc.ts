export interface TocItem {
  id: string;
  label: string;
  number: string;
  parentId?: string;
  locked: boolean;
  children?: TocItem[];
}