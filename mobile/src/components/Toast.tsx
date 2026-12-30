import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../theme';

const ToastContext = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/** A short confirmation at the bottom of the screen, such as "Password changed". */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    AccessibilityInfo.announceForAccessibility(toast.message);
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={(message) => setToast({ message })}>
      {children}
      {toast && (
        <View style={[styles.place, { bottom: insets.bottom + 66 }]} pointerEvents="none">
          <Text style={styles.toast}>{toast.message}</Text>
        </View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  toast: { backgroundColor: color.ink, color: color.white, fontSize: 14.5, lineHeight: 20, fontWeight: '500', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, overflow: 'hidden', textAlign: 'center' },
});
