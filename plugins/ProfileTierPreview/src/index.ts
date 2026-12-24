import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { FluxDispatcher } from "@vendetta/metro/common";
import { storage } from "@vendetta/plugin";
import Settings from "./settings";

const UserStore = findByStoreName("UserStore");
const UserProfileStore = findByStoreName("UserProfileStore");

let unpatches: (() => void)[] = [];

function initDefaults() {
  if (storage.enabled === undefined) storage.enabled = true;
  if (storage.includeBoostMax === undefined) storage.includeBoostMax = true;
  if (storage.primaryHex === undefined) storage.primaryHex = "#5865F2";
  if (storage.secondaryHex === undefined) storage.secondaryHex = "#EB459E";
  if (storage.sharedSince === undefined) storage.sharedSince = "2020-01-01T00:00:00.000Z";
}

function hexToInt(hex: string, fallback: number): number {
  const clean = String(hex ?? "").replace(/^#/, "");
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function buildState() {
  initDefaults();
  return {
    sharedSince: storage.sharedSince,
    colorInt: hexToInt(storage.primaryHex, 0x5865f2),
    secondaryInt: hexToInt(storage.secondaryHex, 0xeb459e),
  };
}

function patchObjectInPlace(target: Record<string, any>, patch: Record<string, any>) {
  Object.assign(target, patch);
  return target;
}

function emitStoreUpdates() {
  try {
    UserProfileStore?.doEmitChanges?.();
  } catch {}
  try {
    FluxDispatcher?.dispatch?.({ type: "CONNECTION_OPEN_SUPPLEMENTAL" });
  } catch {}
}

function patchProfile(profile: any, targetId?: string) {
  if (!profile || storage.enabled === false) return profile;

  const currentUserId = UserStore?.getCurrentUser?.()?.id;
  if (!currentUserId) return profile;
  if (targetId && targetId !== currentUserId) return profile;

  const state = buildState();
  patchObjectInPlace(profile, {
    premiumType: 2,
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
        after("getUserProfile", UserProfileStore, ([userId], res) =>
          patchProfile(res, userId)
        )
      );
    }

    if (UserProfileStore?.getGuildMemberProfile) {
      unpatches.push(
        after("getGuildMemberProfile", UserProfileStore, ([userId], res) =>
          patchProfile(res, userId)
        )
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

export const onLoad = plugin.onLoad;
export const onUnload = plugin.onUnload;
export const settings = plugin.settings;
export default plugin;
