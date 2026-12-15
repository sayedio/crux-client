import { createLoader, parseAsStringLiteral } from 'nuqs/server';
import { TAXONOMY_TYPES } from '@/shared';

export const vocabularySearchParams = {
  type: parseAsStringLiteral(TAXONOMY_TYPES).withDefault('SPECIALIZATION'),
};

export const loadVocabularySearchParams = createLoader(vocabularySearchParams);
