import { useCallback, useState, type ReactNode } from 'react';

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from '@/components/ui/alert-dialog';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Toast, ToastDescription, ToastTitle, useToast } from '@/components/ui/toast';

/** Shows a short toast. `kind` maps to the gluestack toast action. */
export function useNotify() {
  const toast = useToast();
  return useCallback(
    (title: string, description?: string, kind: 'success' | 'error' | 'info' = 'info') => {
      toast.show({
        placement: 'top',
        duration: 2500,
        render: ({ id }) => (
          <Toast nativeID={`toast-${id}`} action={kind} variant="solid" className="rounded-2xl">
            <ToastTitle>{title}</ToastTitle>
            {description ? <ToastDescription>{description}</ToastDescription> : null}
          </Toast>
        ),
      });
    },
    [toast],
  );
}

interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

/**
 * Imperative confirm dialog: `const { confirm, dialog } = useConfirm();`
 * render `{dialog}` once and call `confirm({...})`.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => {
    if (!busy) setOptions(null);
  };

  const dialog = (
    <AlertDialog isOpen={!!options} onClose={close} size="md">
      <AlertDialogBackdrop />
      <AlertDialogContent className="rounded-3xl">
        <AlertDialogHeader>
          <Heading size="md" className="text-foreground">
            {options?.title}
          </Heading>
        </AlertDialogHeader>
        <AlertDialogBody className="mt-2 mb-4">
          {typeof options?.message === 'string' ? <Text className="text-muted-foreground">{options.message}</Text> : options?.message}
        </AlertDialogBody>
        <AlertDialogFooter className="gap-2">
          <Button variant="outline" onPress={close} isDisabled={busy}>
            <ButtonText>Cancel</ButtonText>
          </Button>
          <Button
            variant={options?.destructive ? 'destructive' : 'default'}
            isDisabled={busy}
            onPress={async () => {
              if (!options) return;
              setBusy(true);
              try {
                await options.onConfirm();
              } finally {
                setBusy(false);
                setOptions(null);
              }
            }}
          >
            <ButtonText>{options?.confirmLabel ?? 'Confirm'}</ButtonText>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm: setOptions, dialog };
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
