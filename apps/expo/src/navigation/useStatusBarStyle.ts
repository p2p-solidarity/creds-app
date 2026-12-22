import { useIsFocused, useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Status-bar ink for a screen that paints its own ground whatever the theme.
 *
 * iOS takes it from the native stack screen (`UIViewControllerBasedStatusBarAppearance`),
 * so `<StatusBar>` does nothing there; a tab hands it to the stack above. Android
 * is the other way round: the stack reads `auto` as white and the next screen
 * never corrects it, so there the bar is set directly.
 */
export function useStatusBarStyle(style: 'light' | 'dark'): void {
  const navigation = useNavigation();
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    if (Platform.OS === 'android') {
      StatusBar.setStyle(style);
      return () => { StatusBar.setStyle('auto'); };
    }
    // `getState()` is still undefined on the first focus after launch.
    const stack = 'jumpTo' in navigation ? navigation.getParent() : navigation;
    stack?.setOptions({ statusBarStyle: style });
    return () => { stack?.setOptions({ statusBarStyle: 'auto' }); };
  }, [focused, navigation, style]);
}
