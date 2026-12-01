import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * Cards in rows of equal columns (#45): every cell has the same width, the last row keeps
 * empty cells when it is not full, and the cards of a row stretch to the tallest one. Give
 * each child a `key`, and have the card fill its cell (`h-full`).
 */
export function EqualGrid({ columns, children }: { columns: number; children: ReactNode }) {
  const cells = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let index = 0; index < cells.length; index += columns) {
    rows.push(cells.slice(index, index + columns));
  }
  return (
    <View className="gap-3">
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row gap-3">
          {row.map((cell, index) => (
            <View key={index} className="min-w-0 flex-1">
              {cell}
            </View>
          ))}
          {Array.from({ length: columns - row.length }, (_, index) => (
            <View key={`empty-${index}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
