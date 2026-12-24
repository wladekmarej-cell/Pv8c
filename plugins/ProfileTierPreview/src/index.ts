import { storage } from "@vendetta/plugin";
import { findByName, findByProps, findStore } from "@vendetta/metro";
import { FluxDispatcher } from "@vendetta/metro/common";
import { after } from "@vendetta/patcher";
import Settings from "./settings";

const bunnyJsx = (window as any).bunny?.api?.react?.jsx;
const MS_PER_DAY = 86_400_000;
const DAYS_PER_MONTH = 30.4375;

export const BADGE_THEME_HEX = {
  gold: "#F5B82E",
  platinum: "#C7D2DE",
  diamond: "#5FD1F9",
  emerald: "#18C97E",
  ruby: "#E0115F",
  opal: "#B388FF",
} as const;

export type NitroTierKey = keyof typeof BADGE_THEME_HEX;
export const TIER_KEYS = Object.keys(BADGE_THEME_HEX) as NitroTierKey[];

const NITRO_TIERS = [
  { key: "gold", minMonths: 6 },
  { key: "platinum", minMonths: 12 },
  { key: "diamond", minMonths: 24 },
  { key: "emerald", minMonths: 36 },
  { key: "ruby", minMonths: 60 },
  { key: "opal", minMonths: 72 },
] as const;

// Clean Discord CDN badge icons (no third-party API calls)
const BADGE_ICONS = {
  nitro: "https://cdn.discordapp.com/badge-icons/2ba85e8026a8614b640c2837bcdfe21b.png",
  boost: "https://cdn.discordapp.com/badge-icons/ec92202290b48d0879b7413d2dde3bab.png",
};

function addMonths(base: Date, months: number): Date {
  const d = new Date(base.getTime());
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}

function normalizeHex(input: unknown, fallback: string): string {
  const clean = typeof input === "string" ? input.trim() : "";
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean.toUpperCase() : fallback;
}

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 0xff) * factor);
  const g = clamp(((n >> 8) & 0xff) * factor);
  const b = clamp((n & 0xff) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

function patchObjectInPlace(target: Record<string, unknown>, patch: Record<string, unknown>) {
  for (const [key, value] of Object.entries(patch)) {
    try {
      Object.defineProperty(target, key, { value, configurable: true, writable: true });
    } catch {
      target[key] = value;
    }
  }
}

function getStores() {
  const UserStore =
    findStore?.("UserStore") ?? findByProps?.("getCurrentUser", "getUser") ?? null;
  const UserProfileStore =
    findStore?.("UserProfileStore") ?? findByProps?.("getUserProfile") ?? null;
  return { UserStore, UserProfileStore };
}

function emitStoreUpdates() {
  const { UserStore, UserProfileStore } = getStores();
  UserStore?.emitChange?.();
  UserProfileStore?.emitChange?.();
}

export function rerollSeed() {
  storage.seed = Math.random();
  emitStoreUpdates();
}

function buildState(now = new Date()) {
  const tierKey = TIER_KEYS.includes(storage.tier as NitroTierKey)
    ? (storage.tier as NitroTierKey)
    : "diamond";
  const idx = Math.max(0, NITRO_TIERS.findIndex((t) => t.key === tierKey));
  const tier = NITRO_TIERS[idx];
  const next = idx < NITRO_TIERS.length - 1 ? NITRO_TIERS[idx + 1] : null;

  const rng = storage.autoDates ? Number(storage.seed) || Math.random() : 0.5;
  const minMo = tier.minMonths;
  const maxMo = next ? next.minMonths - 1 : minMo + 12;
  const sharedMonths = Number(
    (minMo + 1 + rng * Math.max(0.5, maxMo - minMo - 1.2)).toFixed(2)
  );

  const whole = Math.floor(sharedMonths);
  const extraDays = Math.round((sharedMonths - whole) * DAYS_PER_MONTH);
  const sharedSince = new Date(addMonths(now, -whole).getTime() - extraDays * MS_PER_DAY);

  const earliestMs = Date.UTC(2017, 0, 1);
  const latestAllowedMs = addMonths(sharedSince, -3).getTime();
  const createdMs =
    latestAllowedMs <= earliestMs
      ? earliestMs
      : Math.floor(earliestMs + rng * (latestAllowedMs - earliestMs));

  const hex = normalizeHex(storage.customHex, BADGE_THEME_HEX[tierKey]);
  const secondaryHex = shadeHex(hex, 0.55);

  return {
    tierKey,
    sharedSince,
    createdDate: new Date(createdMs),
    hex,
    colorInt: parseInt(hex.replace("#", ""), 16),
    secondaryInt: parseInt(secondaryHex.replace("#", ""), 16),
  };
}

let unpatches: Array<() => void> = [];

export default {
  onLoad: () => {
    storage.tier ??= "diamond";
    storage.customHex ??= "";
    storage.showNitroBadge ??= true;
    storage.includeBoostMax ??= false;
    storage.autoDates ??= true;
    storage.seed ??= Math.random();

    const { UserStore, UserProfileStore } = getStores();
    const currentUserId = UserStore?.getCurrentUser?.()?.id;
    const badgeProps: Record<string, { id: string; source: { uri: string }; label: string }> = {};

    // 1. Patch JSX badge rendering (exact pattern from working plugin)
    if (bunnyJsx?.onJsxCreate) {
      bunnyJsx.onJsxCreate("ProfileBadge", (_component: any, ret: any) => {
        if (ret?.props?.id?.startsWith("ptp-")) {
          const cached = badgeProps[ret.props.id];
          if (cached) {
            ret.props.source = cached.source;
            ret.props.label = cached.label;
            ret.props.id = cached.id;
          }
        }
      });

      bunnyJsx.onJsxCreate("RenderBadge", (_component: any, ret: any) => {
        if (ret?.props?.id?.startsWith("ptp-")) {
          const cached = badgeProps[ret.props.id];
          if (cached) {
            Object.assign(ret.props, cached);
          }
        }
      });
    }

    // 2. Patch useBadges directly so badges appear on your profile with no network requests
    const badgeModule = findByName?.("useBadges", false);
    if (badgeModule) {
      unpatches.push(
        after("default", badgeModule, ([user]: unknown[], result: any) => {
          const targetId = (user as any)?.userId;
          if (!result || !currentUserId || targetId !== currentUserId) return result;

          const state = buildState();
          const tierLabel = state.tierKey.charAt(0).toUpperCase() + state.tierKey.slice(1);

          if (storage.showNitroBadge) {
            const id = "ptp-nitro";
            badgeProps[id] = {
              id,
              source: { uri: BADGE_ICONS.nitro },
              label: `Nitro ${tierLabel} (since ${state.sharedSince.toISOString().slice(0, 10)})`,
            };
            if (!result.some((b: any) => b?.id === id)) {
              result.push({ id, description: badgeProps[id].label, icon: "dummy" });
            }
          }

          if (storage.includeBoostMax) {
            const id = "ptp-boost";
            badgeProps[id] = {
              id,
              source: { uri: BADGE_ICONS.boost },
              label: `Server Boosting since ${state.sharedSince.toISOString().slice(0, 10)}`,
            };
            if (!result.some((b: any) => b?.id === id)) {
              result.push({ id, description: badgeProps[id].label, icon: "dummy" });
            }
          }

          return result;
        })
      );
    }

    // 3. Patch UserStore / UserProfileStore for theme colors & dates
    if (UserStore?.getCurrentUser) {
      unpatches.push(
        after("getCurrentUser", UserStore, (_args: unknown[], user: any) => {
          if (!user || (currentUserId && user.id !== currentUserId)) return user;
          const state = buildState();
          patchObjectInPlace(user as Record<string, unknown>, {
            premiumType: 2,
            accentColor: state.colorInt,
            bannerColor: state.hex,
            createdAt: state.createdDate,
          });
          return user;
        })
      );
    }

    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
        after("getUserProfile", UserProfileStore, (_args: unknown[], profile: any) => {
          const targetId = _args?.[0];
          if (!profile || (currentUserId && targetId && targetId !== currentUserId)) return profile;
          const state = buildState();
          patchObjectInPlace(profile as Record<string, unknown>, {
            premiumType: 2,
            premiumSince: state.sharedSince,
            premiumGuildSince: storage.includeBoostMax ? state.sharedSince : null,
            accentColor: state.colorInt,
            themeColors: [state.colorInt, state.secondaryInt],
          });
          return profile;
        })
      );
    }

    try {
      emitStoreUpdates();
      FluxDispatcher?.dispatch?.({ type: "CONNECTION_OPEN_SUPPLEMENTAL" });
    } catch {}
  },

  onUnload: () => {
    for (const stop of unpatches) {
      try {
        stop();
      } catch {}
    }
    unpatches = [];
  },

  settings: Settings,
};
