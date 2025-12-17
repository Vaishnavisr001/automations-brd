// brd-template.data.ts
// Default BRD template (auto-numbering friendly). Keep this file in src/app/data/
// You can edit prompts here or update via Settings UI.

export interface BrdPrompt {
  id: string;
  title: string;          // e.g. "Default Prompt", "Detailed Prompt"
  content: string;
  isDefault: boolean;
}

export interface BrdTemplateItem {
  id: string;           // auto-generated like "1.0" or "1.1"
  title: string;
  parentId?: string | null; // null for top-level
  prompts: BrdPrompt[];   // Multiple prompts per section
  isDefault?: boolean;    // true = part of default template (non-editable for makers)
  locked?: boolean;       // true = cannot be deleted or modified
}

export const DEFAULT_BRD_TEMPLATE: BrdTemplateItem[] = [
  {
    id: '1.0',
    title: 'Introduction',
    parentId: null,
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_0_default',
        title: 'Default Introduction Prompt',
        content: `Read the provided content and generate a well-structured "Introduction" section suitable for a formal document. The introduction should clearly and concisely explain the purpose, background, and context of the subject matter as presented in the source. Begin by summarizing the overall objective or aim of the project, product, or topic. Then, describe the background or circumstances that led to its development, including any relevant challenges, needs, or regulatory requirements. Highlight the significance and intended impact of the initiative, referencing any legal, operational, or business drivers as appropriate. If applicable, mention the scope, key features, or unique aspects that distinguish this subject from others. Ensure the introduction is written in a professional and accessible tone, suitable for readers who may not be familiar with the details. The final output should be a cohesive, multi-paragraph narrative that provides readers with a clear understanding of what the document is about, why it exists, and its importance within the broader organizational or industry context.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.1',
    title: 'Scope of the Project',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_1_default',
        title: 'Default Scope Prompt',
        content: `Read the provided content and generate a well-structured "Scope of the Project" section suitable for a formal document. Clearly distinguish between what is included ("In Scope") and what is excluded ("Out of Scope") in the project. Begin by summarizing the key areas, functionalities, processes, or deliverables that the project will address or implement. For each item in scope, provide a brief explanation of its relevance or purpose within the project. Next, explicitly list any areas, features, responsibilities, or requirements that are not covered by the project, explaining why they are excluded if relevant. Ensure that both "In Scope" and "Out of Scope" items are presented in a clear, organized manner—using bullet points or subheadings as appropriate. The section should be written in a professional and accessible tone, suitable for readers who may not be familiar with the technical or business details. Avoid jargon unless it is defined. The final output should provide readers with a precise understanding of the boundaries of the project, helping to set expectations and prevent misunderstandings about what will and will not be delivered.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.2',
    title: 'Purpose',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_2_default',
        title: 'Default Purpose Prompt',
        content: `Read the provided content and generate a well-structured "Purpose" section suitable for a formal document. Present the output as a series of clear, concise bullet points (not as a paragraph or table). Each bullet should address a distinct aspect of the project's purpose, such as the background or context that led to the project, the main objectives or intent, the specific goals to be achieved, and the anticipated benefits for stakeholders or the organization. Ensure that each point is focused, relevant, and written in professional, accessible language suitable for readers who may not be familiar with technical or business details. Avoid jargon unless it is defined. The final output should provide readers with a clear, bullet-point summary of why the project exists, what it aims to accomplish, and its significance within the broader organizational or industry context.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.3',
    title: 'Stakeholders',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_3_default',
        title: 'Default Stakeholders Prompt',
        content: `Read the provided content and generate a comprehensive "Stakeholders" section suitable for a formal document. Present the information in a structured table format, as is standard in Business Requirement Documents. The table should include columns for Stakeholder, Role/Function, Access Screens, and Responsibilities. For each stakeholder group or role identified in the source material, fill in the corresponding row with a concise description of their function within the project, the system screens or modules they can access, and a clear, bulleted list of their key responsibilities. Ensure that each entry is specific, relevant, and tailored to the context of the project. Avoid generic descriptions and focus on the unique contributions and permissions of each stakeholder. The section should be written in professional, accessible language, suitable for readers who may not be familiar with technical or organizational details.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.4',
    title: 'Overview',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_4_default',
        title: 'Default Overview Prompt',
        content: `From the transcript, create a clear summary of how the project is organized — including its main components, phases, milestones, and major deliverables. Use a professional tone and ensure logical flow between project stages.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.5',
    title: 'AS-IS Process',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_5_default',
        title: 'Default AS-IS Process Prompt',
        content: `Extract all references to the current process from the transcript. Write a detailed explanation of how the current system or workflow operates, what challenges exist, and what problems the project aims to solve. Use bullet points or tables for clarity if necessary.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.6',
    title: 'TO-BE Process',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_6_default',
        title: 'Default TO-BE Process Prompt',
        content: `Using the transcript, write a well-structured narrative comparing the current state with the future state. Highlight process improvements, automation, efficiency gains, and user experience enhancements that will result from the project.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.7',
    title: 'Constraints to be Overcome',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_7_default',
        title: 'Default Constraints Prompt',
        content: `Create a detailed section identifying all constraints and challenges based on the transcript — including technical, operational, financial, and human factors. Provide descriptive paragraphs for each, outlining mitigation strategies or dependencies.`,
        isDefault: true
      }
    ]
  },
  {
    id: '1.8',
    title: 'Abbreviations & Definitions',
    parentId: '1.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_8_default',
        title: 'Default Abbreviations Prompt',
        content: `Extract all abbreviations, acronyms, and specialized terms from the provided content. For each, provide a clear, concise, and context-specific definition as it is used within the source material. Present the results in a two-column table with the headers "Abbreviation/Term" and "Definition." Ensure that each abbreviation or term appears only once, and that definitions are tailored to the context of the document or subject matter.`,
        isDefault: true
      }
    ]
  },
  {
    id: '2.0',
    title: 'Requirements',
    parentId: null,
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_2_0_default',
        title: 'Default Requirements Prompt',
        content: `Provide the main Requirements section.`,
        isDefault: true
      }
    ]
  },
  {
    id: '2.1',
    title: 'High Level System Flow',
    parentId: '2.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_2_1_default',
        title: 'Default System Flow Prompt',
        content: `Create a High Level System Flow description with steps, actors, and data movement across components.`,
        isDefault: true
      }
    ]
  },
  {
    id: '2.2',
    title: 'Functional Requirements',
    parentId: '2.0',
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_2_2_default',
        title: 'Default Functional Requirements Prompt',
        content: `List Functional Requirements with IDs, descriptions, and acceptance criteria.`,
        isDefault: true
      }
    ]
  }
];