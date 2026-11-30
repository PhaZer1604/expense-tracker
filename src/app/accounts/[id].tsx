import { useLocalSearchParams } from 'expo-router';

import { AccountForm } from '@/components/account-form';
import { EmptyState } from '@/components/finance';
import { Screen, ScreenHeader } from '@/components/screen';
import { getAccount } from '@/db/repos/accounts';
import { useQuery } from '@/hooks/use-query';

export default function EditAccount() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const account = useQuery(`account-${id}`, () => getAccount(id));

  if (account.data === undefined) return null;
  if (account.data === null) {
    return (
      <Screen modal header={<ScreenHeader back title="Account" />}>
        <EmptyState title="Account not found" />
      </Screen>
    );
  }
  return <AccountForm key={account.data.id} existing={account.data} />;
}
