import { Check, Pencil, Trash, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Divider, Field } from '@/components/controls';
import { errorMessage, useConfirm, useNotify } from '@/components/feedback';
import { EmptyState } from '@/components/finance';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader, SectionTitle } from '@/components/screen';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { createLabel, deleteLabel, listLabels, renameLabel, type LabelWithCount } from '@/db/repos/labels';
import { useQuery } from '@/hooks/use-query';
import { useApp } from '@/providers/app-provider';

export default function Labels() {
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const labels = useQuery('labels-all', listLabels);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  const add = async () => {
    if (!name.trim()) return;
    try {
      await createLabel(name);
      setName('');
    } catch (e) {
      notify('Could not add label', errorMessage(e), 'error');
    }
  };

  const remove = (l: LabelWithCount) =>
    confirm({
      title: 'Delete label?',
      message:
        l.usage > 0
          ? `“${l.name}” will be removed from ${l.usage} transaction(s). The transactions themselves are kept.`
          : `“${l.name}” will be deleted.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => deleteLabel(l.id),
    });

  return (
    <Screen header={<ScreenHeader back title="Labels" subtitle="Tag transactions across categories" />}>
      <GlassSurface className="flex-row items-end gap-2 p-4">
        <View className="flex-1">
          <Field label="New label" value={name} onChangeText={setName} placeholder="e.g. Vacation 2026" onSubmitEditing={add} returnKeyType="done" maxLength={24} />
        </View>
        <Button className="rounded-2xl h-12" onPress={add} isDisabled={!name.trim()}>
          <ButtonText>Add</ButtonText>
        </Button>
      </GlassSurface>

      <SectionTitle>Your labels</SectionTitle>
      <GlassSurface>
        {labels.data?.length ? (
          labels.data.map((l, i) => (
            <View key={l.id}>
              {i > 0 ? <Divider /> : null}
              {editing === l.id ? (
                <EditRow label={l} onDone={() => setEditing(null)} />
              ) : (
                <LabelRow label={l} onEdit={() => setEditing(l.id)} onDelete={() => remove(l)} />
              )}
            </View>
          ))
        ) : (
          <EmptyState title="No labels" />
        )}
      </GlassSurface>
      {dialog}
    </Screen>
  );
}

function LabelRow({ label, onEdit, onDelete }: { label: LabelWithCount; onEdit: () => void; onDelete: () => void }) {
  const { palette } = useApp();
  return (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <View style={{ backgroundColor: label.color }} className="h-3 w-3 rounded-full" />
      <View className="flex-1">
        <Text className="text-foreground text-base">{label.name}</Text>
        <Text className="text-muted-foreground text-xs">
          {label.usage} transaction{label.usage === 1 ? '' : 's'}
          {label.is_default ? ' · predefined' : ''}
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Rename ${label.name}`} hitSlop={8} onPress={onEdit} className="p-2">
        <Pencil size={17} color={palette.muted} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${label.name}`} hitSlop={8} onPress={onDelete} className="p-2">
        <Trash size={17} color={palette.destructive} />
      </Pressable>
    </View>
  );
}

function EditRow({ label, onDone }: { label: LabelWithCount; onDone: () => void }) {
  const { palette } = useApp();
  const notify = useNotify();
  const [value, setValue] = useState(label.name);
  const save = async () => {
    try {
      await renameLabel(label.id, value);
      onDone();
    } catch (e) {
      notify('Could not rename', errorMessage(e), 'error');
    }
  };
  return (
    <View className="flex-row items-center gap-2 px-4 py-2">
      <TextInput
        value={value}
        onChangeText={setValue}
        autoFocus
        onSubmitEditing={save}
        maxLength={24}
        accessibilityLabel="Label name"
        style={{ color: palette.foreground, flex: 1, fontSize: 16, paddingVertical: 8 }}
      />
      <Pressable accessibilityRole="button" accessibilityLabel="Save" onPress={save} className="p-2">
        <Check size={20} color={palette.primaryText} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onDone} className="p-2">
        <X size={20} color={palette.muted} />
      </Pressable>
    </View>
  );
}
