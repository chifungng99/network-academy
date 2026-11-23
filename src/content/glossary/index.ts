import { glossaryTerm, type GlossaryTerm } from '../schema';
import { terms } from './terms';

export const glossary: GlossaryTerm[] = terms
  .map((t) => glossaryTerm.parse(t))
  .sort((a, b) => a.term.localeCompare(b.term));

const byId = new Map(glossary.map((t) => [t.id, t]));

export function getTerm(id: string): GlossaryTerm | undefined {
  return byId.get(id);
}
