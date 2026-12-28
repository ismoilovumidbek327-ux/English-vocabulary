import { CEFRLevel, PartOfSpeech, VocabCategory, VocabWord } from '../../types/vocab';

/**
 * Compact pipe-delimited entry format:
 * word|ipa|pos|level|defEN|uz|uzExp|synCSV|antCSV|collocSemi|ex1|ex1Uz|ex2|ex2Uz|context
 */
export function hydratePipeBlock(category: VocabCategory, raw: string, prefix: string): VocabWord[] {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  return lines.map((line, idx) => {
    const p = line.split('|').map((s) => s.trim());
    const word = p[0] || `term-${idx}`;
    const slug = word.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const posRaw = (p[2] || 'adjective') as PartOfSpeech;
    const validPos: PartOfSpeech =
      posRaw === 'verb' || posRaw === 'noun' || posRaw === 'adverb' ? posRaw : 'adjective';
    const level: CEFRLevel = p[3] === 'C2' ? 'C2' : 'C1';
    return {
      id: `${prefix}-${slug}-${idx}`,
      word,
      ipa: p[1] || '',
      partOfSpeech: validPos,
      level,
      category,
      definition: p[4] || '',
      uzbek: p[5] || '',
      uzbekExplanation: p[6] || p[5] || '',
      synonyms: (p[7] || '').split(',').map((s) => s.trim()).filter(Boolean),
      antonyms: (p[8] || '').split(',').map((s) => s.trim()).filter(Boolean),
      collocations: (p[9] || '').split(';').map((s) => s.trim()).filter(Boolean),
      example: p[10] || '',
      exampleUzbek: p[11] || '',
      example2: p[12] || p[10] || '',
      example2Uzbek: p[13] || p[11] || '',
      context: p[14] || category,
    };
  });
}
