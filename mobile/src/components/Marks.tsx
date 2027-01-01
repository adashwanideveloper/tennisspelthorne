import { Text, View } from 'react-native';

/** Points from 1 to 5, as filled tennis-ball dots. */
export function Marks({ marks }: { marks: { label: string; points: number }[] }) {
  return (
    <View className="gap-2.5 rounded-[20px] bg-mist px-4 py-3.5" style={{ borderCurve: 'continuous' }}>
      {marks.map((mark) => (
        <View key={mark.label} className="flex-row items-center justify-between gap-3" accessible accessibilityLabel={`${mark.label}, ${mark.points} of 5`}>
          <Text className="flex-1 text-[15px] leading-[20px] font-medium text-ink">{mark.label}</Text>
          <View className="flex-row gap-1.5">{[1, 2, 3, 4, 5].map((point) => <View key={point} className={`h-3.5 w-3.5 rounded-full ${point <= mark.points ? 'bg-brand' : 'bg-[#CFDAE3]'}`} />)}</View>
        </View>
      ))}
    </View>
  );
}
