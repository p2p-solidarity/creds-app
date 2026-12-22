import { useIsFocused, useNavigation } from 'expo-router';
import { useEffect } from 'react';

/**
 * Status-bar ink for a screen that paints its own ground whatever the theme.
 * iOS takes it from the native stack screen (`UIViewControllerBasedStatusBarAppearance`),
 * so `<StatusBar>` does nothing there; a tab hands it to the stack above.
 */
export function useStatusBarStyle(style: 'light' | 'dark'): void {
  const navigation = useNavigation();
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    // `getState()` is still undefined on the first focus after launch.
    const stack = 'jumpTo' in navigation ? navigation.getParent() : navigation;
    stack?.setOptions({ statusBarStyle: style });
    return () => { stack?.setOptions({ statusBarStyle: 'auto' }); };
  }, [focused, navigation, style]);
}
