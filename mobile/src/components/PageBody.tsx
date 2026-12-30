import { StyleSheet, View } from 'react-native';
import { Body, Section } from './Type';

/**
 * The same rules as the website (backend/app/Support/PageText.php): an empty line starts a new paragraph,
 * a short first line above more text is its heading, and lines that start with "- " are a list.
 */
export function PageBody({ text }: { text: string }) {
  return (
    <View>
      {text.trim().split(/\r?\n\s*\r?\n/).map((block, index) => {
        const [first, ...rest] = block.split(/\r?\n/);
        const hasHeading = rest.length > 0 && first.length <= 80 && !/^- |[.,:;]$/.test(first);
        const lines = hasHeading ? rest : [first, ...rest];
        return (
          <View key={index} style={styles.block}>
            {hasHeading && <Section style={styles.heading}>{first}</Section>}
            {lines.map((line, position) =>
              line.startsWith('- ') ? (
                <View key={position} style={styles.item}><Body>{'\u2022'}</Body><Body selectable style={styles.flex}>{line.slice(2)}</Body></View>
              ) : (
                <Body key={position} selectable>{line}</Body>
              ),
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { marginBottom: 14 },
  heading: { marginBottom: 3 },
  item: { flexDirection: 'row', gap: 9, paddingLeft: 2, marginTop: 2 },
});
