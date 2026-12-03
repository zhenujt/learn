/** @returns A direct link to the Chinese 16-week learning path. */
export function StudyPlanLink() {
  const base = import.meta.env.VITE_SITE_BASE_PATH ?? "/";
  return <a className="study-plan-link" href={`${base}docs-simple-grammar/?doc=dev-meeting-english%2F00-study-plan.zh.md`}>学习路线</a>;
}
