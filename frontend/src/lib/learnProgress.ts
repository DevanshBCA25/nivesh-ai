const KEY = "nivesh.learn.v1";
export type Progress = Record<string, { score: number; total: number; at: string }>;

export function loadProgress(): Progress {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Progress; } catch { return {}; }
}

export function saveResult(slug: string, score: number, total: number) {
  const p = loadProgress();
  const prev = p[slug];
  if (!prev || score >= prev.score) p[slug] = { score, total, at: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new Event("nivesh-learn"));
}

/** A guide counts as complete when at least 2 of its 3 questions were right. */
export const passed = (r?: { score: number; total: number }) => !!r && r.score >= Math.ceil(r.total * 0.66);

export function badges(p: Progress, totalGuides: number) {
  const done = Object.values(p).filter(passed).length;
  const perfect = Object.values(p).filter((r) => r.score === r.total).length;
  return [
    { name: "First step", hint: "Complete 1 guide quiz", got: done >= 1, icon: "🌱" },
    { name: "Half way", hint: "Complete 4 guide quizzes", got: done >= 4, icon: "📘" },
    { name: "Perfect score", hint: "Get every answer right in a quiz", got: perfect >= 1, icon: "🎯" },
    { name: "Money graduate", hint: `Complete all ${totalGuides} guides`, got: done >= totalGuides, icon: "🎓" },
  ];
}
