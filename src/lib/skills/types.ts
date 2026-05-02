export interface Skill {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  icon: string; // emoji
  keywords: string[];
  systemPromptAdditions: string;
  defaultParameters: Record<string, unknown>;
  starterTemplate?: string;
}
