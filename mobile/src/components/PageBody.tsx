import { StyleSheet, View } from 'react-native';
import { font } from '../theme';
import { Body, Heading } from './Type';

/** Paragraphs are split by an empty line. A short first line above more text is that paragraph's heading. */
export function PageBody({ text }: { text: string }) {
  return (
    <View>
      {text.trim().split(/\r?\n\s*\r?\n/).map((block, index) => {
        const [first, ...rest] = block.split(/\r?\n/);
        const hasHeading = rest.length > 0 && first.length <= 60 && !/[.,:;]$/.test(first);
        return (
          <View key={index} style={styles.block}>
            {hasHeading && <Heading style={styles.heading}>{first}</Heading>}
            <Body selectable>{(hasHeading ? rest : [first, ...rest]).join('\n')}</Body>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { marginBottom: 18 },
  heading: { fontFamily: font.label, fontSize: 19, lineHeight: 25, letterSpacing: 0, marginBottom: 4 },
});
