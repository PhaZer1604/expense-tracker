import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import {
  AddChip,
  ColorSwatches,
  Divider,
  Field,
  IconGrid,
} from "@/components/controls";
import { errorMessage, useConfirm, useNotify } from "@/components/feedback";
import { EmptyState } from "@/components/finance";
import { Screen, ScreenHeader, SectionTitle } from "@/components/screen";
import { Card } from "@/components/surface";
import { Button, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import {
  countCategoryUsage,
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "@/db/repos/categories";
import type { Category, CategoryKind } from "@/db/types";
import { useQuery } from "@/hooks/use-query";
import { CATEGORY_COLORS, CATEGORY_ICON_KEYS } from "@/lib/icons";
import { useApp } from "@/providers/app-provider";

export default function CategoryScreen() {
  const params = useLocalSearchParams<{
    id: string;
    kind?: string;
    parent?: string;
  }>();
  const isNew = params.id === "new";
  const category = useQuery(`category-${params.id}`, () =>
    isNew ? Promise.resolve(null) : getCategory(params.id),
  );
  const parentId = isNew
    ? (params.parent ?? null)
    : (category.data?.parent_id ?? null);
  const parent = useQuery(`category-parent-${parentId}`, () =>
    parentId ? getCategory(parentId) : Promise.resolve(null),
  );

  if (category.data === undefined || parent.data === undefined) return null;
  if (!isNew && category.data === null) {
    return (
      <Screen modal header={<ScreenHeader back title="Category" />}>
        <EmptyState title="Category not found" />
      </Screen>
    );
  }
  const kind: CategoryKind =
    category.data?.kind ??
    parent.data?.kind ??
    (params.kind === "income" ? "income" : "expense");
  return (
    <CategoryForm
      key={params.id}
      existing={category.data}
      parent={parent.data}
      kind={kind}
    />
  );
}

function CategoryForm({
  existing,
  parent,
  kind,
}: {
  existing: Category | null;
  parent: Category | null;
  kind: CategoryKind;
}) {
  const { palette } = useApp();
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const isSub = !!parent;

  const [name, setName] = useState(existing?.name ?? "");
  const [icon, setIcon] = useState(existing?.icon ?? "tag");
  const [color, setColor] = useState(
    existing?.color ?? parent?.color ?? CATEGORY_COLORS[0],
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const children = useQuery(`category-children-${existing?.id}`, async () =>
    existing && !isSub
      ? (await listCategories(kind)).filter((c) => c.parent_id === existing.id)
      : [],
  );

  const save = async () => {
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    try {
      if (existing)
        await updateCategory(existing.id, {
          name,
          icon,
          color: isSub ? (parent?.color ?? color) : color,
        });
      else
        await createCategory({
          kind,
          parent_id: parent?.id ?? null,
          name,
          icon,
          color: isSub ? (parent?.color ?? color) : color,
        });
      router.back();
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const usage = await countCategoryUsage(existing.id);
    const target = parent ? `“${parent.name}”` : "“Other”";
    confirm({
      title: "Delete category?",
      message:
        usage > 0
          ? `${usage} transaction(s) will be moved to ${target}.${isSub ? "" : " Its subcategories will be deleted too."}`
          : `“${existing.name}” will be deleted.${isSub ? "" : " Its subcategories will be deleted too."}`,
      confirmLabel: "Delete",
      destructive: true,
      onConfirm: async () => {
        try {
          await deleteCategory(existing.id);
          router.back();
        } catch (e) {
          notify("Could not delete", errorMessage(e), "error");
        }
      },
    });
  };

  const title = existing
    ? isSub
      ? "Edit subcategory"
      : "Edit category"
    : isSub
      ? "New subcategory"
      : "New category";

  return (
    <Screen
      modal
      header={
        <ScreenHeader
          back
          title={title}
          subtitle={
            isSub
              ? `In ${parent?.name}`
              : kind === "income"
                ? "Income"
                : "Expense"
          }
        />
      }
    >
      <Card className="gap-4 p-4">
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Coffee"
          error={error}
          maxLength={32}
        />
      </Card>

      <SectionTitle>Icon</SectionTitle>
      <Card className="p-4">
        <IconGrid
          icons={CATEGORY_ICON_KEYS}
          value={icon}
          onChange={setIcon}
          color={isSub ? parent?.color : color}
        />
      </Card>

      {!isSub ? (
        <>
          <SectionTitle>Color</SectionTitle>
          <Card className="p-4">
            <ColorSwatches
              colors={CATEGORY_COLORS}
              value={color}
              onChange={setColor}
            />
          </Card>
        </>
      ) : null}

      {existing && !isSub ? (
        <>
          <SectionTitle>Subcategories</SectionTitle>
          <Card>
            {(children.data ?? []).map((c, i) => (
              <View key={c.id}>
                {i > 0 ? <Divider /> : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/categories/[id]",
                      params: { id: c.id },
                    })
                  }
                  className="flex-row items-center gap-3 px-4 py-3.5 active:bg-foreground/5"
                >
                  <Text className="text-foreground flex-1">{c.name}</Text>
                  <ChevronRight size={16} color={palette.muted} />
                </Pressable>
              </View>
            ))}
            <View className="p-3">
              <AddChip
                label="Add subcategory"
                onPress={() =>
                  router.push({
                    pathname: "/categories/[id]",
                    params: { id: "new", parent: existing.id, kind },
                  })
                }
              />
            </View>
          </Card>
        </>
      ) : null}

      <Button
        size="lg"
        className="rounded-2xl mt-2"
        onPress={save}
        isDisabled={saving}
      >
        <ButtonText>
          {saving ? "Saving…" : existing ? "Save changes" : "Add"}
        </ButtonText>
      </Button>
      {existing && !existing.is_default ? (
        <Button variant="ghost" className="rounded-2xl" onPress={remove}>
          <ButtonText className="text-destructive">Delete category</ButtonText>
        </Button>
      ) : null}
      {existing?.is_default ? (
        <Text className="text-muted-foreground text-xs text-center">
          Default categories can be renamed but not deleted.
        </Text>
      ) : null}
      {dialog}
    </Screen>
  );
}
