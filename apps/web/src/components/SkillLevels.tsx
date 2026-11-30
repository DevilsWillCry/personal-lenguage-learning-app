import type { DashboardResponse, Skill } from "@lla/shared";

export const SKILL_LABEL: Record<Skill, string> = {
  reading: "Reading", listening: "Listening", speaking: "Speaking", writing: "Writing",
  vocabulary: "Vocabulary", grammar: "Grammar", pronunciation: "Pronunciation",
};

export function SkillLevels({ skills }: { skills: DashboardResponse["skills"] }) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {skills.map((s) => (
        <li key={s.skill} className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
          <span>{SKILL_LABEL[s.skill]}</span>
          {s.confidence === "none" ? (
            <span className="text-sm opacity-70">Not assessed yet</span>
          ) : (
            <span className="flex items-center gap-2 text-sm">
              <span className="font-semibold">{s.cefr}</span>
              <span className="opacity-70">{s.confidence} confidence</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
