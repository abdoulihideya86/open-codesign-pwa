import type { Skill } from "./types";

const skillRegistry = new Map<string, Skill>();

export function registerSkill(skill: Skill): void {
  skillRegistry.set(skill.id, skill);
}

export function getSkill(id: string): Skill | undefined {
  return skillRegistry.get(id);
}

export function listSkills(): Skill[] {
  return Array.from(skillRegistry.values());
}

export function selectSkills(prompt: string): Skill[] {
  const lower = prompt.toLowerCase();
  const matched: Array<{ skill: Skill; score: number }> = [];

  for (const skill of skillRegistry.values()) {
    let score = 0;
    for (const keyword of skill.keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        score += 1;
      }
    }
    if (score > 0) {
      matched.push({ skill, score });
    }
  }

  // Sort by score descending and return top skills
  matched.sort((a, b) => b.score - a.score);
  return matched.slice(0, 3).map((m) => m.skill);
}

export function buildSkillPrompt(skills: Skill[]): string {
  if (skills.length === 0) return "";

  const parts = skills.map(
    (skill) => `## Skill: ${skill.name}\n${skill.systemPromptAdditions}`
  );

  return `## Active Design Skills\n\nThe following design skills are relevant to the user's request:\n\n${parts.join("\n\n")}`;
}
