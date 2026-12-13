import { EXCERPTS, FLAT_STEPS } from './course';
import type { CatalogEntry } from '../types/course';

const related: Record<string, string> = {
  'pstack:automate-me': 'meta-2',
  'pstack:reflect': 'meta-2',
  'pstack:why': 'h2h-1',
  'pstack:architect': 'h2h-1',
  'pstack:agent:comment-sicko': 'h2h-2',
  'pstack:create-verification-skill': 'h2h-2',
  'pstack:create-formal-verification-skill': 'h2h-2',
  'pstack:no-comments': 'h2h-2',
  'pstack:statechart': 'h2h-2',
  'matt:to-spec': 'matt-2',
  'matt:handoff': 'matt-3',
};

export function lessonForAsset(item: CatalogEntry) {
  const source = FLAT_STEPS.find(({ step }) => step.excerptIds.some(id => {
    const excerpt = EXCERPTS[id];
    return excerpt?.repo === item.repo && excerpt.relPath === item.relPath;
  }));
  // Assets with no dedicated discussion link to the matching overview, explicitly labelled.
  const overview = item.kind === 'principle' ? 'pstack-2'
    : item.kind === 'playbook' ? 'pstack-1'
    : item.kind === 'agent' ? 'pstack-3'
    : item.repo === 'mattpocock' ? 'matt-1' : 'landscape-1';
  const { chapter, step } = source ?? FLAT_STEPS.find(x => x.step.id === (related[item.id] ?? overview))!;
  return {
    label: (source || related[item.id] ? '讲解' : '分类导读') + ' · ' + chapter.number + '.' + step.stepNum + ' ' + step.shortTitle,
    href: '#/learn/' + chapter.slug + '/' + step.stepNum,
  };
}

export function matchesAsset(item: CatalogEntry, term: string) {
  return [item.name, item.description, item.bucket, item.relPath].some(text => text.toLowerCase().includes(term));
}
