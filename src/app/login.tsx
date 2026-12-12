import { Lock, Mail } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Field } from "@/components/controls";
import { useNotify } from "@/components/feedback";
import { Backdrop, Card } from "@/components/surface";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { useApp } from "@/providers/app-provider";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Web entry point. Phase 1: UI only — authentication (Supabase) and the
 * online features arrive in phase 2. No credentials are sent or stored.
 */
export default function LoginScreen() {
  const { palette } = useApp();
  const notify = useNotify();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );

  const submit = () => {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim()))
      next.email = "Enter a valid email address.";
    if (password.length < 8)
      next.password = "Password must be at least 8 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setPassword("");
    notify(
      "Online features are coming soon",
      "Sign-in and expense splitting will be available in a future update.",
      "info",
    );
  };

  return (
    <Backdrop>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <View style={{ width: "100%", maxWidth: 420 }} className="gap-6">
          <View className="items-center gap-2">
            <View className="h-16 w-16 items-center justify-center rounded-3xl bg-primary">
              <Text className="text-primary-foreground text-2xl font-extrabold">
                E
              </Text>
            </View>
            <Heading size="3xl" className="text-foreground tracking-tight">
              EXP
            </Heading>
            <Text className="text-muted-foreground text-center">
              Track spending. Split with friends.
            </Text>
          </View>

          <Card className="gap-4 p-6" radius={28}>
            <Heading size="lg" className="text-foreground">
              Sign in
            </Heading>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              inputMode="email"
              error={errors.email}
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
              autoComplete="current-password"
              error={errors.password}
              onSubmitEditing={submit}
            />
            <Button size="lg" className="rounded-2xl mt-2" onPress={submit}>
              <ButtonText>Sign in</ButtonText>
            </Button>
            <Button
              variant="link"
              onPress={() =>
                notify("Sign-up is coming soon", undefined, "info")
              }
            >
              <ButtonText>Create an account</ButtonText>
            </Button>
          </Card>

          <Card className="flex-row items-start gap-3 p-4" radius={20}>
            <View className="pt-0.5">
              <Lock size={16} color={palette.muted} />
            </View>
            <Text className="text-muted-foreground text-xs flex-1">
              Expense recording works offline in the EXP mobile app for Android
              and iOS, and your records stay on your device. The web app is for
              online features such as splitting expenses.
            </Text>
          </Card>
          <View className="flex-row items-center justify-center gap-1.5">
            <Mail size={12} color={palette.muted} />
            <Text className="text-muted-foreground text-xs">
              Online features are coming soon.
            </Text>
          </View>
        </View>
      </ScrollView>
    </Backdrop>
  );
}
