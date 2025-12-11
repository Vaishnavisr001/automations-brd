export interface DefaultPrompt {
  id: string;
  section: string;
  subsection?: string;
  heading: string;
  prompt: string;
  isEditable: boolean;
}

export const DEFAULT_PROMPTS: DefaultPrompt[] = [
  {
    id: '1.0',
    section: 'INTRODUCTION',
    heading: '1.0 INTRODUCTION',
    prompt: `Read the provided content and generate a well-structured "Introduction" section suitable for a formal document. The introduction should clearly and concisely explain the purpose, background, and context of the subject matter as presented in the source. Begin by summarizing the overall objective or aim of the project, product, or topic. Then, describe the background or circumstances that led to its development, including any relevant challenges, needs, or regulatory requirements. Highlight the significance and intended impact of the initiative, referencing any legal, operational, or business drivers as appropriate. If applicable, mention the scope, key features, or unique aspects that distinguish this subject from others. Ensure the introduction is written in a professional and accessible tone, suitable for readers who may not be familiar with the details. The final output should be a cohesive, multi-paragraph narrative that provides readers with a clear understanding of what the document is about, why it exists, and its importance within the broader organizational or industry context.`,
    isEditable: false
  },
  {
    id: '1.1',
    section: 'INTRODUCTION',
    subsection: 'Scope of the Project',
    heading: '1.1 SCOPE OF THE PROJECT',
    prompt: `Read the provided content and generate a well-structured "Scope of the Project" section suitable for a formal document. Clearly distinguish between what is included ("In Scope") and what is excluded ("Out of Scope") in the project. Begin by summarizing the key areas, functionalities, processes, or deliverables that the project will address or implement. For each item in scope, provide a brief explanation of its relevance or purpose within the project. Next, explicitly list any areas, features, responsibilities, or requirements that are not covered by the project, explaining why they are excluded if relevant. Ensure that both "In Scope" and "Out of Scope" items are presented in a clear, organized manner—using bullet points or subheadings as appropriate. The section should be written in a professional and accessible tone, suitable for readers who may not be familiar with the technical or business details. Avoid jargon unless it is defined. The final output should provide readers with a precise understanding of the boundaries of the project, helping to set expectations and prevent misunderstandings about what will and will not be delivered.`,
    isEditable: false
  },
  {
    id: '1.2',
    section: 'INTRODUCTION',
    subsection: 'Purpose',
    heading: '1.2 PURPOSE',
    prompt: `Read the provided content and generate a well-structured "Purpose" section suitable for a formal document. Present the output as a series of clear, concise bullet points (not as a paragraph or table). Each bullet should address a distinct aspect of the project's purpose, such as the background or context that led to the project, the main objectives or intent, the specific goals to be achieved, and the anticipated benefits for stakeholders or the organization. Ensure that each point is focused, relevant, and written in professional, accessible language suitable for readers who may not be familiar with technical or business details. Avoid jargon unless it is defined. The final output should provide readers with a clear, bullet-point summary of why the project exists, what it aims to accomplish, and its significance within the broader organizational or industry context.`,
    isEditable: false
  },
  {
    id: '1.3',
    section: 'INTRODUCTION',
    subsection: 'Stakeholders',
    heading: '1.3 STAKEHOLDERS',
    prompt: `Read the provided content and generate a comprehensive "Stakeholders" section suitable for a formal document. Present the information in a structured table format, as is standard in Business Requirement Documents. The table should include columns for Stakeholder, Role/Function, Access Screens, and Responsibilities. For each stakeholder group or role identified in the source material, fill in the corresponding row with a concise description of their function within the project, the system screens or modules they can access, and a clear, bulleted list of their key responsibilities. Ensure that each entry is specific, relevant, and tailored to the context of the project. Avoid generic descriptions and focus on the unique contributions and permissions of each stakeholder. The section should be written in professional, accessible language, suitable for readers who may not be familiar with technical or organizational details.`,
    isEditable: false
  },
  {
    id: '1.4',
    section: 'INTRODUCTION',
    subsection: 'Overview',
    heading: '1.4 OVERVIEW',
    prompt: `From the transcript, create a clear summary of how the project is organized — including its main components, phases, milestones, and major deliverables. Use a professional tone and ensure logical flow between project stages.`,
    isEditable: false
  },
  {
    id: '1.5',
    section: 'INTRODUCTION',
    subsection: 'AS-IS Process',
    heading: '1.5 AS-IS PROCESS',
    prompt: `Extract all references to the current process from the transcript. Write a detailed explanation of how the current system or workflow operates, what challenges exist, and what problems the project aims to solve. Use bullet points or tables for clarity if necessary.`,
    isEditable: false
  },
  {
    id: '1.6',
    section: 'INTRODUCTION',
    subsection: 'TO-BE Process',
    heading: '1.6 TO-BE PROCESS',
    prompt: `Using the transcript, write a well-structured narrative comparing the current state with the future state. Highlight process improvements, automation, efficiency gains, and user experience enhancements that will result from the project.`,
    isEditable: false
  },
  {
    id: '1.7',
    section: 'INTRODUCTION',
    subsection: 'Abbreviation & Definitions',
    heading: '1.7 ABBREVIATIONS AND DEFINITIONS',
    prompt: `Extract all abbreviations, acronyms, and specialized terms from the provided content. For each, provide a clear, concise, and context-specific definition as it is used within the source material. Present the results in a two-column table with the headers "Abbreviation/Term" and "Definition." Ensure that each abbreviation or term appears only once, and that definitions are tailored to the context of the document or subject matter. Include not only abbreviations but also key terms or concepts that are essential for understanding the content, even if they are not shortened forms. Exclude generic words or terms that are not relevant to the main topic.`,
    isEditable: false
  },
  {
    id: '2.0',
    section: 'REQUIREMENTS',
    heading: '2.0 REQUIREMENTS',
    prompt: `Generate a comprehensive Requirements section that outlines all functional and non-functional requirements for the project. Structure the content with clear subsections and use professional formatting suitable for a Business Requirements Document.`,
    isEditable: false
  },
  {
    id: '2.1',
    section: 'REQUIREMENTS',
    subsection: 'High Level System Flow',
    heading: '2.1 HIGH LEVEL SYSTEM FLOW',
    prompt: `Create a detailed description of the high-level system flow, including key processes, decision points, and interactions between different system components. Use clear, step-by-step explanations that can be understood by both technical and non-technical stakeholders.`,
    isEditable: false
  },
  {
    id: '2.2',
    section: 'REQUIREMENTS',
    subsection: 'Functional Requirements',
    heading: '2.2 FUNCTIONAL REQUIREMENTS',
    prompt: `Generate a comprehensive list of functional requirements based on the provided content. Each requirement should be clearly stated, numbered, and include acceptance criteria where appropriate. Focus on what the system should do rather than how it should be implemented.`,
    isEditable: false
  }
];