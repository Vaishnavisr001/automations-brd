export interface BrdInstruction {
  fontFamily: string;
  fontSize: string;
  headingStyle: string;
  subHeadingStyle: string;
  bodyStyle: string;

  // Formatting Requirements
  useTablesForRequirements: boolean;
  useBulletPoints: boolean;
  useNumberedLists: boolean;
  includeAcceptanceCriteria: boolean;

  // Document Structure Instructions
  tableFormat: string;
  bulletStyle: string;
  listFormat: string;
  sectionLayout: string;
}

export const DEFAULT_BRD_INSTRUCTIONS: BrdInstruction = {
  fontFamily: 'Arial, sans-serif',
  fontSize: '11pt',
  headingStyle: 'Bold, 14pt, #2c3e50',
  subHeadingStyle: 'Bold, 12pt, #34495e',
  bodyStyle: 'Normal, 11pt, #2c3e50',

  // Formatting Requirements
  useTablesForRequirements: true,
  useBulletPoints: true,
  useNumberedLists: true,
  includeAcceptanceCriteria: true,

  // Document Structure Instructions
  tableFormat: 'Default',
  bulletStyle: 'Disc',
  listFormat: 'Decimal',
  sectionLayout: 'Standard'
};