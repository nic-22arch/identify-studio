import { useCallback, useRef, type RefObject } from "react";
import { Platform, ScrollView, TextInput } from "react-native";

/**
 * Keeps a focused field visible above the keyboard inside a ScrollView, on any
 * screen size. iOS handles this natively via the ScrollView's
 * `automaticallyAdjustKeyboardInsets` prop; Android has no equivalent, so on
 * focus we measure the field against the ScrollView and scroll it into view.
 */
export function useKeyboardAwareScroll() {
  const scrollViewRef = useRef<ScrollView>(null);

  const scrollToField = useCallback((fieldRef: RefObject<TextInput | null>) => {
    if (Platform.OS !== "android") return;
    const scrollView = scrollViewRef.current;
    const scrollNode = scrollView?.getNativeScrollRef();
    const field = fieldRef.current;
    if (!scrollView || !scrollNode || !field) return;

    requestAnimationFrame(() => {
      field.measureLayout(
        scrollNode,
        (_x, y, _width, height) => {
          scrollView.scrollTo({ y: Math.max(y + height - 200, 0), animated: true });
        },
        () => undefined,
      );
    });
  }, []);

  return { scrollViewRef, scrollToField };
}
