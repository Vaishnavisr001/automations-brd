// excel.service.ts
// lightweight helper: uses dynamic import of xlsx when available
import { Injectable } from '@angular/core';
import { TocItem } from './models';

@Injectable({ providedIn: 'root' })
export class ExcelService {
  async parseTocFromExcel(file: File): Promise<TocItem[]> {
    // dynamic import so project doesn't break if xlsx isn't installed
    const XLSX = await import('xlsx').then(m => m.default || m);
    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(arrayBuffer, { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    // expect columns: id (optional), title, parentId (optional), prompt, isDefault (optional)
    const parsed: TocItem[] = rows.map((r, i) => ({
      id: r.id ? String(r.id) : undefined as any,
      title: String(r.title || `Untitled ${i+1}`),
      parentId: r.parentId ? String(r.parentId) : null,
      prompt: String(r.prompt || ''),
      isDefault: !!r.isDefault
    }));
    // If id missing, consumer should call settingsService.generateNextId when saving
    return parsed;
  }

  exportTocToExcel(items: TocItem[], filename = 'brd-template.xlsx') {
    return import('xlsx').then(XLSX => {
      const lib = (XLSX as any).default || XLSX;
      const ws = lib.utils.json_to_sheet(items);
      const wb = lib.utils.book_new();
      lib.utils.book_append_sheet(wb, ws, 'TOC');
      lib.writeFile(wb, filename);
    });
  }

  async exportPromptsToExcel(prompts: any[], filename = 'brd-default-prompts.xlsx') {
    return import('xlsx').then(XLSX => {
      const lib = (XLSX as any).default || XLSX;
      
      // Prepare data for Excel export
      const exportData = prompts.map(prompt => ({
        'Section ID': prompt.id,
        'Section': prompt.section,
        'Subsection': prompt.subsection || '',
        'Heading': prompt.heading,
        'Prompt': prompt.prompt,
        'Editable': prompt.isEditable ? 'Yes' : 'No',
        'Last Modified': new Date().toISOString().split('T')[0]
      }));

      const ws = lib.utils.json_to_sheet(exportData);
      
      // Set column widths for better readability
      const colWidths = [
        { wch: 12 }, // Section ID
        { wch: 15 }, // Section
        { wch: 20 }, // Subsection
        { wch: 30 }, // Heading
        { wch: 80 }, // Prompt
        { wch: 10 }, // Editable
        { wch: 15 }  // Last Modified
      ];
      ws['!cols'] = colWidths;

      const wb = lib.utils.book_new();
      lib.utils.book_append_sheet(wb, ws, 'BRD Prompts');
      lib.writeFile(wb, filename);
    });
  }

  async parsePromptsFromExcel(file: File): Promise<any[]> {
    const XLSX = await import('xlsx').then(m => m.default || m);
    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(arrayBuffer, { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    return rows.map(row => ({
      id: row['Section ID'] || row.id,
      section: row['Section'] || row.section,
      subsection: row['Subsection'] || row.subsection,
      heading: row['Heading'] || row.heading,
      prompt: row['Prompt'] || row.prompt,
      isEditable: (row['Editable'] || row.isEditable) === 'Yes' || (row['Editable'] || row.isEditable) === true
    }));
  }
}