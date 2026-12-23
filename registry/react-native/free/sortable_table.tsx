// ---nihi
// title: Sortable Table
// description: A table whose rows glide to their new places when a column header is tapped.
// category: lists
// tags: table, data table, sort, columns, grid, leaderboard, prices
// use: Comparing a few numbers across up to about fifty rows.
// avoid: There are thousands of rows, or more than four columns on a phone.
// keys: Tab = Moves between headers | Enter or Space = Sorts by the focused one, then reverses it
// a11y: Headers announce the sort direction, and each cell is read with its column name.
// motion: Every row springs to its new position, so the eye can follow it.
// ---

import { useMemo, useState } from 'react';
import { PixelRatio, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** One column of a SortableTable. */
export interface TableColumnSpec<T> {
  /** The header. */
  title: string;
  /** What a cell shows. */
  text: (row: T) => string;
  /** What to sort by. Defaults to text. */
  sortBy?: (row: T) => string | number;
  /** Aligns to the end and starts sorting from the largest value. */
  numeric?: boolean;
  /** Share of the width. Defaults to 1. */
  flex?: number;
}

export interface SortableTableProps<T> {
  /** The columns, in reading order. */
  columns: TableColumnSpec<T>[];
  /** The rows, in any order. */
  rows: T[];
  /** The column it is sorted by at first. Defaults to 0. */
  initialColumn?: number;
  /** Called with the pressed row. */
  onRowPress?: (row: T) => void;
}

/**
 * Rows that can be sorted by any column.
 *
 * ```tsx
 * <SortableTable
 *   rows={teams}
 *   columns={[
 *     { title: 'Team', text: (t) => t.name, flex: 2 },
 *     { title: 'Points', text: (t) => `${t.points}`, sortBy: (t) => t.points, numeric: true },
 *   ]}
 * />
 * ```
 */
export function SortableTable<T>({ columns, rows, initialColumn = 0, onRowPress }: SortableTableProps<T>) {
  const theme = useNiHiTheme();
  const [column, setColumn] = useState(initialColumn);
  const [descending, setDescending] = useState(columns[initialColumn]?.numeric ?? false);
  const height = 16 * PixelRatio.getFontScale() * 1.4 + 26;

  // Place of each row, by its index in rows.
  const order = useMemo(() => {
    const spec = columns[column]!;
    const key = (row: T) => spec.sortBy?.(row) ?? spec.text(row);
    const indices = rows.map((_, i) => i);
    indices.sort((a, b) => {
      const x = key(rows[a]!);
      const y = key(rows[b]!);
      const by = x < y ? -1 : x > y ? 1 : 0;
      return descending ? -by : by;
    });
    const places: number[] = [];
    indices.forEach((row, place) => {
      places[row] = place;
    });
    return places;
  }, [columns, rows, column, descending]);

  const sort = (i: number) => {
    setDescending(i === column ? !descending : (columns[i]!.numeric ?? false));
    setColumn(i);
  };

  return (
    <View style={styles.table}>
      <View style={styles.headers}>
        {columns.map((spec, i) => (
          <Header key={i} spec={spec} active={i === column} descending={descending} onPress={() => sort(i)} />
        ))}
      </View>
      <View style={[styles.divider, { backgroundColor: theme.line }]} />
      <View style={{ height: height * rows.length }}>
        {rows.map((row, i) => (
          <RowView
            key={i}
            row={row}
            place={order[i]!}
            height={height}
            columns={columns}
            onPress={onRowPress ? () => onRowPress(row) : undefined}
          />
        ))}
      </View>
    </View>
  );
}

function Header<T>({
  spec,
  active,
  descending,
  onPress,
}: {
  spec: TableColumnSpec<T>;
  active: boolean;
  descending: boolean;
  onPress: () => void;
}) {
  const theme = useNiHiTheme();
  const shown = useSpring(active ? 1 : 0);
  const turn = useSpring(descending ? 0.5 : 0, { spring: theme.bouncy });
  const arrow = useAnimatedStyle(() => {
    const size = 16 * Math.min(Math.max(shown.value, 0), 1);
    return { width: size, height: size, transform: [{ rotate: `${turn.value * 6.2832}rad` }] };
  });
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={`Sort by ${spec.title}`}
      accessibilityValue={active ? (descending ? 'Highest first' : 'Lowest first') : undefined}
      radius={8}
      style={{ flex: spec.flex ?? 1 }}
    >
      <View style={[styles.header, { justifyContent: spec.numeric ? 'flex-end' : 'flex-start' }]}>
        <Text numberOfLines={1} style={[styles.title, { color: active ? theme.onSurface : theme.muted }]}>
          {spec.title}
        </Text>
        <Animated.View style={arrow}>
          <Svg width="100%" height="100%" viewBox="0 0 24 24">
            <Path
              fill={theme.onSurface}
              d="M12.98 18.98V7.83L17.86 12.7C18.28 13.08 18.89 13.08 19.31 12.7C19.69 12.33 19.69 11.67 19.31 11.3L12.7 4.69C12.33 4.31 11.67 4.31 11.3 4.69L4.69 11.3C4.31 11.67 4.31 12.33 4.69 12.7C5.11 13.08 5.72 13.08 6.09 12.7L11.02 7.83V18.98C11.02 19.55 11.44 20.02 12 20.02C12.56 20.02 12.98 19.55 12.98 18.98Z"
            />
          </Svg>
        </Animated.View>
      </View>
    </Pressable>
  );
}

function RowView<T>({
  row,
  place,
  height,
  columns,
  onPress,
}: {
  row: T;
  place: number;
  height: number;
  columns: TableColumnSpec<T>[];
  onPress?: () => void;
}) {
  const theme = useNiHiTheme();
  const at = useSpring(place);
  const slot = useAnimatedStyle(() => ({ top: at.value * height }));
  const cells = (
    <View accessible={onPress == null} style={[styles.cells, { height, borderBottomColor: theme.line }]}>
      {columns.map((spec, i) => (
        <View key={i} style={[styles.cell, { flex: spec.flex ?? 1 }]}>
          <Text
            numberOfLines={1}
            accessibilityLabel={`${spec.title}: ${spec.text(row)}`}
            style={[styles.value, { color: theme.onSurface, textAlign: spec.numeric ? 'right' : 'left' }]}
          >
            {spec.text(row)}
          </Text>
        </View>
      ))}
    </View>
  );
  return (
    <Animated.View style={[styles.row, { height }, slot]}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityLabel={columns.map((spec) => `${spec.title}: ${spec.text(row)}`).join(', ')}
          scale={0.99}
          radius={4}
        >
          {cells}
        </Pressable>
      ) : (
        cells
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  table: { alignSelf: 'stretch' },
  headers: { flexDirection: 'row' },
  header: { minHeight: 46, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  title: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  divider: { height: 1 },
  row: { position: 'absolute', left: 0, right: 0 },
  cells: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  cell: { paddingHorizontal: 8 },
  value: { fontSize: 16, lineHeight: 22, fontVariant: ['tabular-nums'] },
});
