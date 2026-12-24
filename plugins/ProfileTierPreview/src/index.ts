import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import { emitStoreUpdates, initDefaults } from "./constants";
import Settings from "./settings";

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

function patchProfile(profile: any, targetId?: string) {
  if (!profile || storage.enabled === false) return profile;

  const UserStore = findByStoreName("UserStore");
  const currentUserId = UserStore?.getCurrentUser?.()?.id;
  if (!currentUserId) return profile;
  if (targetId && targetId !== currentUserId) return profile;

  const state = buildState();
  const patch = {
    premiumType:
      storage.nitroTier === "none" ? 0 : storage.nitroTier === "basic" ? 1 : 2,
    premiumSince: storage.nitroTier === "none" ? null : state.sharedSince,
    premiumGuildSince: storage.includeBoostMax ? state.sharedSince : null,
    accentColor: state.colorInt,
    themeColors: [state.colorInt, state.secondaryInt],
  };

  try {
    return Object.assign(profile, patch);
  } catch {
    return { ...profile, ...patch };
  }
}

export default {
  onLoad: () => {
    initDefaults();
    const UserProfileStore = findByStoreName("UserProfileStore");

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
