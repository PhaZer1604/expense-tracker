import { useLocalSearchParams } from 'expo-router';

import { BottomPanel } from '@/components/bottom-panel';
import { EmptyState } from '@/components/finance';
import { TransactionForm } from '@/components/transaction-form';
import { getTransaction } from '@/db/repos/transactions';
import { useQuery } from '@/hooks/use-query';

export default function EditTransaction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const txn = useQuery(`txn-${id}`, () => getTransaction(id));

  if (txn.data === undefined) return null;
  if (txn.data === null) {
    return (
      <BottomPanel title="Transaction">
        <EmptyState title="Transaction not found" body="It may have been deleted." />
      </BottomPanel>
    );
  }
  // `key` resets form state if a different transaction is opened.
  return <TransactionForm key={txn.data.id} existing={txn.data} />;
}
