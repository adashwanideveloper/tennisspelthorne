import { Text, View } from 'react-native';

/** Points from 1 to 5, as filled tennis-ball dots. */
export function Marks({ marks }: { marks: { label: string; points: number }[] }) {
  return (
    <View className="gap-3.5 rounded-[24px] bg-mist p-5" style={{ borderCurve: 'continuous' }}>
      {marks.map((mark) => (
        <View key={mark.label} className="flex-row items-center justify-between gap-3" accessible accessibilityLabel={`${mark.label}, ${mark.points} of 5`}>
          <Text className="flex-1 text-[16px] leading-[22px] font-medium text-ink">{mark.label}</Text>
          <View className="flex-row gap-1.5">{[1, 2, 3, 4, 5].map((point) => <View key={point} className={`h-4 w-4 rounded-full ${point <= mark.points ? 'bg-brand' : 'bg-[#D5DEE6]'}`} />)}</View>
        </View>
      ))}
    </View>
  );
}
