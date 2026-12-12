import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Divider } from "@/components/controls";
import { AccountRow } from "@/components/finance";
import { Screen, ScreenHeader, SectionTitle } from "@/components/screen";
import { Card } from "@/components/surface";
import { listAccounts } from "@/db/repos/accounts";
import type { AccountType } from "@/db/types";
import { useQuery } from "@/hooks/use-query";
import { useApp } from "@/providers/app-provider";

const GROUPS: {
  title: string;
  match: (t: AccountType, archived: boolean) => boolean;
}[] = [
  { title: "Cash", match: (t, a) => t === "cash" && !a },
  { title: "Bank accounts", match: (t, a) => t === "bank" && !a },
  { title: "Credit cards", match: (t, a) => t === "credit" && !a },
  { title: "Archived", match: (_t, a) => a },
];

export default function Accounts() {
  const { palette } = useApp();
  const accounts = useQuery("accounts-all", () =>
    listAccounts({ includeArchived: true }),
  );
  const list = accounts.data ?? [];

  return (
    <Screen
      header={
        <ScreenHeader
          back
          title="Accounts"
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add account"
              onPress={() => router.push("/accounts/new")}
              className="h-10 w-10 items-center justify-center rounded-full bg-primary"
            >
              <Plus size={20} color={palette.primaryForeground} />
            </Pressable>
          }
        />
      }
    >
      {GROUPS.map((g) => {
        const items = list.filter((a) => g.match(a.type, !!a.is_archived));
        if (!items.length) return null;
        return (
          <View key={g.title} className="gap-2">
            <SectionTitle>{g.title}</SectionTitle>
            <Card>
              {items.map((a, i) => (
                <View key={a.id}>
                  {i > 0 ? <Divider /> : null}
                  <AccountRow
                    account={a}
                    onPress={() =>
                      router.push({
                        pathname: "/accounts/[id]",
                        params: { id: a.id },
                      })
                    }
                  />
                </View>
              ))}
            </Card>
          </View>
        );
      })}
    </Screen>
  );
}
