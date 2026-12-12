import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect, useImperativeHandle, useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Heading } from '@/components/ui/heading';
import { useApp } from '@/providers/app-provider';

/** Tallest the panel gets; shorter content makes it shorter. */
const HEIGHT_RATIO = 0.78;
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 0.8;

/** Options for a route that renders a BottomPanel: see-through, and the panel animates itself. */
export const BOTTOM_PANEL_OPTIONS = {
  presentation: 'transparentModal',
  animation: 'none',
  gestureEnabled: false,
  contentStyle: { backgroundColor: 'transparent' },
} as const;

export interface BottomPanelHandle {
  close: () => void;
}

interface BottomPanelProps {
  ref?: Ref<BottomPanelHandle>;
  title: string;
  right?: ReactNode;
  /** Replaces the centred title and right slot, e.g. with tabs. */
  header?: ReactNode;
  footer?: ReactNode;
  onRequestClose?: () => void;
  children: ReactNode;
}

function leaveRoute() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function BottomPanel({ ref, title, right, header, footer, onRequestClose, children }: BottomPanelProps) {
  const { palette } = useApp();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();

  const height = useSharedValue(window.height);
  /** 0 = off screen, 1 = open. */
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  /** How much of the panel the keyboard covers. */
  const keyboard = useSharedValue(0);

  const closing = useRef(false);
  const rootHeight = useRef(window.height);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const dragStart = useRef({ y: 0, time: 0 });

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    Keyboard.dismiss();
    progress.set(
      withTiming(0, { duration: 220, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(leaveRoute);
      }),
    );
  };
  const requestClose = onRequestClose ?? close;

  useImperativeHandle(ref, () => ({ close }));

  // Long-lived listeners below always call the latest handler.
  const latestRequestClose = useRef(requestClose);
  useEffect(() => {
    latestRequestClose.current = requestClose;
  });

  useEffect(() => {
    progress.set(withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }));
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      latestRequestClose.current();
      return true;
    });
    return () => back.remove();
  }, [progress]);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
        const covered = Math.max(0, rootHeight.current - e.endCoordinates.screenY);
        keyboard.set(withTiming(covered, { duration: e.duration || 150 }));
      }),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (e) => {
        keyboard.set(withTiming(0, { duration: e?.duration || 150 }));
      }),
      // The content area just shrank: bring the focused field back into view.
      Keyboard.addListener('keyboardDidShow', () => {
        setTimeout(() => {
          const view = scroll.current;
          TextInput.State.currentlyFocusedInput()?.measureInWindow((_x, y, _w, h) => {
            view?.getNativeScrollRef()?.measureInWindow((_sx, sy, _sw, sh) => {
              const hidden = y + h + 16 - (sy + sh);
              if (hidden > 0) view.scrollTo({ y: scrollY.current + hidden, animated: true });
            });
          });
        }, 200);
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [keyboard]);

  // Swipe down on the grab handle or title row.
  const dragEnd = (y: number) => {
    const distance = y - dragStart.current.y;
    const velocity = distance / Math.max(1, Date.now() - dragStart.current.time);
    if (distance > CLOSE_DISTANCE || (distance > 24 && velocity > CLOSE_VELOCITY)) requestClose();
    if (!closing.current) drag.set(withTiming(0, { duration: 180 }));
  };

  const bottomInset = Math.max(insets.bottom, 16);
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * height.get() * HEIGHT_RATIO + drag.get() }],
  }));
  const footerStyle = useAnimatedStyle(() => ({ paddingBottom: Math.max(bottomInset, keyboard.get() + 10) }));

  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        rootHeight.current = e.nativeEvent.layout.height;
        height.set(e.nativeEvent.layout.height);
      }}
    >
      {/* Dialogs opened from the panel render here: on iOS the app-wide overlay sits behind modal routes. */}
      <OverlayProvider>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }, scrimStyle]}>
          <Pressable style={styles.root} onPress={requestClose} accessible={false} testID="panel-scrim" />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          onAccessibilityEscape={requestClose}
          testID="bottom-panel"
          style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }, panelStyle]}
        >
          <View
            onStartShouldSetResponderCapture={(e) => {
              dragStart.current = { y: e.nativeEvent.pageY, time: Date.now() };
              return false;
            }}
            onMoveShouldSetResponder={(e) => e.nativeEvent.pageY - dragStart.current.y > 6}
            // Without this the buttons in the row would keep a drag that starts on them.
            onMoveShouldSetResponderCapture={(e) => e.nativeEvent.pageY - dragStart.current.y > 12}
            onResponderTerminationRequest={() => false}
            onResponderMove={(e) => drag.set(Math.max(0, e.nativeEvent.pageY - dragStart.current.y))}
            onResponderRelease={(e) => dragEnd(e.nativeEvent.pageY)}
            onResponderTerminate={() => drag.set(withTiming(0, { duration: 180 }))}
          >
            <View className="mt-2 h-1 w-10 self-center rounded-full bg-foreground/30" />
            <View className="flex-row items-center gap-2 px-4 pb-2 pt-2">
              <View className="w-10 items-start">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  hitSlop={10}
                  onPress={requestClose}
                  className="h-10 w-10 items-center justify-center rounded-xl bg-foreground/10"
                >
                  <X size={18} color={palette.foreground} />
                </Pressable>
              </View>
              {header ?? (
                <>
                  <Heading size="lg" className="text-foreground flex-1 text-center">
                    {title}
                  </Heading>
                  {/* Same width as the close slot so the title stays centred. */}
                  <View className="w-10 items-end">{right}</View>
                </>
              )}
            </View>
          </View>

          <ScrollView
            ref={scroll}
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={32}
            onScroll={(e) => {
              scrollY.current = e.nativeEvent.contentOffset.y;
            }}
          >
            {children}
          </ScrollView>

          <Animated.View style={footerStyle}>
            {footer ? <View className="px-4 pt-2">{footer}</View> : null}
          </Animated.View>
        </Animated.View>
      </OverlayProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: `${HEIGHT_RATIO * 100}%`,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  // Sized by its content, shrinking (and scrolling) once the panel hits its max height.
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
});
