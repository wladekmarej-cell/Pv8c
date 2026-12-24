import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import {
  BADGE_THEME_HEX,
  TIER_KEYS,
  emitStoreUpdates,
  initDefaults,
  rerollSeed,
  type NitroTierKey,
} from "./constants";
import Settings from "./settings";

const UserStore = findByStoreName("UserStore");
const UserProfileStore = findByStoreName("UserProfileStore");

let unpatches: (() => void)[] = [];

function hexToInt(hex: unknown, fallback: number): number {
  const clean = String(hex ?? "").replace(/^#/, "");
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function buildState() {
  initDefaults();
  return {
    sharedSince: String(storage.sharedSince),
    colorInt: hexToInt(storage.primaryHex, 0x5865f2),
    secondaryInt: hexToInt(storage.secondaryHex, 0xeb459e),
  };
}

function patchObjectInPlace(target: Record<string, any>, patch: Record<string, any>) {
  Object.assign(target, patch);
  return target;
}

function patchProfile(profile: any, targetId?: string) {
  if (!profile || storage.enabled === false) return profile;

  const currentUserId = UserStore?.getCurrentUser?.()?.id;
  if (!currentUserId) return profile;
  if (targetId && targetId !== currentUserId) return profile;

  const state = buildState();
  patchObjectInPlace(profile, {
    premiumType: storage.nitroTier === "none" ? 0 : storage.nitroTier === "basic" ? 1 : 2,
    premiumSince: state.sharedSince,
    premiumGuildSince: storage.includeBoostMax ? state.sharedSince : null,
    accentColor: state.colorInt,
    themeColors: [state.colorInt, state.secondaryInt],
  });
  return profile;
}

const plugin = {
  onLoad: () => {
    initDefaults();

    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
        after("getUserProfile", UserProfileStore, (args, res) => {
          const userId = typeof args?.[0] === "string" ? args[0] : undefined;
          return patchProfile(res, userId);
        })
      );
    }

    if (UserProfileStore?.getGuildMemberProfile) {
      unpatches.push(
        after("getGuildMemberProfile", UserProfileStore, (args, res) => {
          const userId = typeof args?.[0] === "string" ? args[0] : undefined;
          return patchProfile(res, userId);
        })
      );
    }

    emitStoreUpdates();
  },

  onUnload: () => {
    for (const stop of unpatches) {
      try {
        stop();
      } catch {}
    }
    unpatches = [];
    emitStoreUpdates();
  },

  settings: Settings,
};

export { TIER_KEYS, BADGE_THEME_HEX, rerollSeed, emitStoreUpdates };
export type { NitroTierKey };

export const onLoad = plugin.onLoad;
export const onUnload = plugin.onUnload;
export const settings = plugin.settings;
export default plugin;
