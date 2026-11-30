import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { Text } from '@/components/ui/text';

export interface DonutSlice {
  id: string;
  value: number;
  color: string;
  label: string;
}

interface Props {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  centerTitle: string;
  centerValue: string;
  /** Track color for the empty state. */
  trackColor: string;
}

const TAU = Math.PI * 2;
/** Surface gap between slices, in px along the outer edge (dataviz: 2px spacer). */
const GAP_PX = 2.5;

function point(cx: number, cy: number, r: number, a: number) {
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

function arcPath(cx: number, cy: number, rOuter: number, rInner: number, a0: number, a1: number) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const o0 = point(cx, cy, rOuter, a0);
  const o1 = point(cx, cy, rOuter, a1);
  const i1 = point(cx, cy, rInner, a1);
  const i0 = point(cx, cy, rInner, a0);
  return [
    `M ${o0.x} ${o0.y}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${o1.x} ${o1.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${i0.x} ${i0.y}`,
    'Z',
  ].join(' ');
}

/**
 * Donut chart. Slices are drawn in the given (fixed category) order starting
 * at 12 o'clock. Identity is never color-alone: callers always render a legend
 * list with names, amounts and percentages next to it.
 */
export function DonutChart({ slices, size = 220, thickness = 26, selectedId, onSelect, centerTitle, centerValue, trackColor }: Props) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const pad = 6; // room for the selected slice to grow
  const rOuter = size / 2 - pad;
  const rInner = rOuter - thickness;
  const gap = slices.length > 1 ? GAP_PX / rOuter : 0;

  const visible = slices.filter((s) => s.value > 0);
  // Start angle of each slice = running sum of the previous sweeps.
  const starts = visible.map((_, i) => visible.slice(0, i).reduce((sum, p) => sum + (p.value / total) * TAU, 0));
  const paths = visible.map((s, i) => {
      const angle = starts[i];
      const sweep = (s.value / total) * TAU;
      const a0 = angle + gap / 2;
      const a1 = angle + Math.max(sweep - gap / 2, gap / 2 + 0.001);
      const selected = s.id === selectedId;
      const dimmed = selectedId != null && !selected;
      // A single full-circle slice can't be drawn as one arc; stop just short.
      const end = sweep >= TAU - 1e-6 ? a0 + TAU - 0.0001 : a1;
      return (
        <Path
          key={s.id}
          d={arcPath(cx, cy, selected ? rOuter + pad - 1 : rOuter, rInner, a0, end)}
          fill={s.color}
          opacity={dimmed ? 0.35 : 1}
          onPress={onSelect ? () => onSelect(s.id) : undefined}
        />
      );
    });

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size}>
        {total > 0 ? <G>{paths}</G> : <Path d={arcPath(cx, cy, rOuter, rInner, 0, TAU - 0.0001)} fill={trackColor} />}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: thickness + 12 }}>
        <Text className="text-muted-foreground text-xs text-center" numberOfLines={1}>
          {centerTitle}
        </Text>
        <Text className="text-foreground text-xl font-bold text-center" numberOfLines={1} adjustsFontSizeToFit>
          {centerValue}
        </Text>
      </View>
    </View>
  );
}
