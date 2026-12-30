import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect, Circle } from 'react-native-svg';
import { color } from '../theme';

/** White court lines for the right-hand side of a coloured panel. They never run behind text. */
export function CourtLines({ width, top }: { width: number; top?: number }) {
  // With `top`, the court starts at that height with its baseline, which leaves room for the header buttons.
  const cornered = top !== undefined;
  return (
    <View style={[styles.lines, { width, top: top ?? 0 }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 150 240" preserveAspectRatio={cornered ? 'xMaxYMin slice' : 'xMaxYMid slice'}>
        <Path d={cornered ? 'M20 640V2H160M20 74H160M88 2V640M122 2V640' : 'M20-400V640M20 150H160M88-400V640M122-400V640'} fill="none" stroke="#fff" strokeWidth={4} opacity={0.45} />
      </Svg>
    </View>
  );
}

/** The picture on the welcome screen: a hard court from above with a ball just inside the line. */
export function CourtScene() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: color.sky }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 370 480" preserveAspectRatio="xMidYMax slice">
        <G transform="translate(165 -210) rotate(24)">
          <Rect x={0} y={-400} width={360} height={1500} fill={color.court} />
          <G fill="none" stroke="#fff" strokeWidth={6}>
            <Path d="M0-400V1100M360-400V1100M45-400V1100M315-400V1100M45 180H315M45 600H315M180 180V600" />
            <Path d="M-60 390H420" strokeWidth={8.5} />
          </G>
        </G>
        <Circle cx={116} cy={300} r={42} fill={color.courtDeep} />
        <G transform="translate(100 278) rotate(-20) scale(2.200)">
          <Circle r={19} fill={color.ball} />
          <Path d="M-11.800-14.800C-.400-5.700-.400 5.700-11.800 14.800M11.800-14.800C.400-5.700.400 5.700 11.800 14.800" fill="none" stroke="#fff" strokeWidth={2.2} />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { position: 'absolute', right: 0, bottom: 0 },
});
