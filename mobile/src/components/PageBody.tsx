import { View } from 'react-native';
import { wholePostcode } from '../lib/format';
import { Body, Section } from './Type';

/**
 * The same rules as the website (backend/src/site/text.tsx): an empty line starts a new paragraph,
 * a short first line above more text is its heading, and lines that start with "- " are a list.
 */
export function PageBody({ text }: { text: string }) {
  return (
    <View className="mb-3">
      {wholePostcode(text.trim()).split(/\r?\n\s*\r?\n/).map((block, index) => {
        const [first, ...rest] = block.split(/\r?\n/);
        const hasHeading = rest.length > 0 && first.length <= 80 && !/^- |[.,:;]$/.test(first);
        const lines = hasHeading ? rest : [first, ...rest];
        return (
          <View key={index} className="mb-5">
            {hasHeading && <Section className="mb-1.5">{first}</Section>}
            {lines.map((line, position) =>
              line.startsWith('- ') ? (
                <View key={position} className="mt-1.5 flex-row gap-3"><View className="mt-[9px] h-1.5 w-1.5 rounded-full bg-brand" /><Body selectable className="flex-1">{line.slice(2)}</Body></View>
              ) : (
                <Body key={position} selectable muted className={lines[position - 1]?.startsWith('- ') ? 'mt-2.5' : ''}>{line}</Body>
              ),
            )}
          </View>
        );
      })}
    </View>
  );
}
