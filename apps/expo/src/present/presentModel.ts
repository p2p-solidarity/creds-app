/** The metal and night finishes: the physical card and Present's background share them. */
export type PhysicalCardMaterial = 'steel' | 'blackTitanium' | 'brass' | 'creds';

/** What the Present tab is painted on. A plain marker colour is the default;
 *  `cover` is the Page's own cover illustration over its palette. */
export type PresentBackground = 'plain' | 'cover' | PhysicalCardMaterial;

/**
 * Present-only preferences, as an optional augmentation so old `prefs:v1`
 * payloads stay valid while every write goes through `usePreferences.set`.
 */
declare module '@/settings/preferences' {
  interface Preferences {
    readonly presentBackground?: PresentBackground;
    readonly presentPhysicalCardMaterial?: PhysicalCardMaterial;
    readonly presentPhysicalCardEngraveName?: boolean;
    readonly presentPhysicalCardEngraveUsername?: boolean;
    readonly presentPhysicalCardEngraveQr?: boolean;
  }
}
