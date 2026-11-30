import { router } from 'expo-router';
import { ChevronRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Divider, IconBadge, ListRow, Segmented } from '@/components/controls';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { listCategoryTree } from '@/db/repos/categories';
import type { CategoryKind } from '@/db/types';
import { useQuery } from '@/hooks/use-query';
import { useApp } from '@/providers/app-provider';

export default function Categories() {
  const { palette } = useApp();
  const [kind, setKind] = useState<CategoryKind>('expense');
  const tree = useQuery(`cat-tree-${kind}`, () => listCategoryTree(kind));
  const open = (id: string) => router.push({ pathname: '/categories/[id]', params: { id } });

  return (
    <Screen
      header={
        <ScreenHeader
          back
          title="Categories"
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add category"
              onPress={() => router.push({ pathname: '/categories/[id]', params: { id: 'new', kind } })}
              className="h-10 w-10 items-center justify-center rounded-full bg-primary"
            >
              <Plus size={20} color={palette.primaryForeground} />
            </Pressable>
          }
        />
      }
    >
      <Segmented<CategoryKind>
        value={kind}
        onChange={setKind}
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
      />
      {(tree.data ?? []).map((root) => (
        <GlassSurface key={root.id}>
          <ListRow
            title={root.name}
            subtitle={root.is_default ? 'Default' : 'Custom'}
            left={<IconBadge icon={root.icon} color={root.color} />}
            right={<ChevronRight size={18} color={palette.muted} />}
            onPress={() => open(root.id)}
          />
          {root.children.map((c) => (
            <View key={c.id}>
              <Divider />
              <Pressable accessibilityRole="button" onPress={() => open(c.id)} className="flex-row items-center gap-3 py-3 pl-16 pr-4 active:bg-foreground/5">
                <View style={{ backgroundColor: c.color }} className="h-2 w-2 rounded-full" />
                <Text className="text-foreground flex-1">{c.name}</Text>
                <ChevronRight size={16} color={palette.muted} />
              </Pressable>
            </View>
          ))}
        </GlassSurface>
      ))}
    </Screen>
  );
}
