import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import { emitStoreUpdates, initDefaults } from "./constants";
import Settings from "./settings";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

type SavedProfile = {
  premiumType: any;
  premiumSince: any;
  premiumGuildSince: any;
  accentColor: any;
  themeColors: any;
  badges: any;
};

let unpatches: (() => void)[] = [];
const originals = new WeakMap<object, SavedProfile>();
const touchedProfiles = new Set<object>();

function hexToInt(hex: unknown, fallback: number): number {
  const clean = String(hex ?? "").replace(/^#/, "");
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatBadgeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Jan 1, 2020";
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function cloneBadgeList(badges: any): any {
  if (!Array.isArray(badges)) return badges;
  return badges.map((b) => (b && typeof b === "object" ? { ...b } : b));
}

function saveOriginal(profile: Record<string, any>) {
  if (originals.has(profile)) return;
  originals.set(profile, {
    premiumType: profile.premiumType,
    premiumSince: profile.premiumSince,
    premiumGuildSince: profile.premiumGuildSince,
    accentColor: profile.accentColor,
    themeColors: Array.isArray(profile.themeColors)
      ? [...profile.themeColors]
      : profile.themeColors,
    badges: cloneBadgeList(profile.badges),
  });
  touchedProfiles.add(profile);
}

function restoreProfile(profile: Record<string, any>) {
  const saved = originals.get(profile);
  if (!saved) return;
  try {
    Object.assign(profile, {
      premiumType: saved.premiumType,
      premiumSince: saved.premiumSince,
      premiumGuildSince: saved.premiumGuildSince,
      accentColor: saved.accentColor,
      themeColors: Array.isArray(saved.themeColors)
        ? [...saved.themeColors]
        : saved.themeColors,
      badges: cloneBadgeList(saved.badges),
    });
  } catch {}
}

function buildState() {
  initDefaults();
  const sharedSince = String(storage.sharedSince);
  return {
    sharedSince,
    dateLabel: formatBadgeDate(sharedSince),
    colorInt: hexToInt(storage.primaryHex, 0x5865f2),
    secondaryInt: hexToInt(storage.secondaryHex, 0xeb459e),
  };
}

function patchBadges(savedBadges: any, tier: string, dateLabel: string): any {
  if (!Array.isArray(savedBadges)) return savedBadges;
  if (tier === "none") {
    return savedBadges
      .filter(
        (b) =>
          b?.id !== "premium" &&
          !(typeof b?.id === "string" && b.id.startsWith("premium_tenure"))
      )
      .map((b) => (b && typeof b === "object" ? { ...b } : b));
  }
  return savedBadges.map((b) => {
    if (b && typeof b === "object" && b.id === "premium") {
      return { ...b, description: `Subscriber since ${dateLabel}` };
    }
    return b && typeof b === "object" ? { ...b } : b;
  });
}

function patchProfile(profile: any, targetId?: string) {
  if (!profile || typeof profile !== "object") return profile;

  const UserStore = findByStoreName("UserStore");
  const currentUserId = UserStore?.getCurrentUser?.()?.id;
  if (!currentUserId) return profile;
  if (targetId && targetId !== currentUserId) return profile;

  saveOriginal(profile);
  const saved = originals.get(profile);
  if (!saved) return profile;

  if (storage.enabled === false) {
    restoreProfile(profile);
    return profile;
  }

  const state = buildState();
  const tier = String(storage.nitroTier ?? "nitro");
  const isFullNitro = tier === "nitro";
  const isNone = tier === "none";

  const patch = {
    premiumType: isNone ? 0 : tier === "basic" ? 1 : 2,
    premiumSince: isNone ? null : state.sharedSince,
    premiumGuildSince:
      isFullNitro && storage.includeBoostMax ? state.sharedSince : null,
    accentColor: isFullNitro ? state.colorInt : saved.accentColor,
    themeColors: isFullNitro
      ? [state.colorInt, state.secondaryInt]
      : Array.isArray(saved.themeColors)
        ? [...saved.themeColors]
        : saved.themeColors,
    badges: patchBadges(saved.badges, tier, state.dateLabel),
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
    for (const prof of touchedProfiles) {
      restoreProfile(prof as Record<string, any>);
    }
    touchedProfiles.clear();
    emitStoreUpdates();
  },

  settings: Settings,
};
