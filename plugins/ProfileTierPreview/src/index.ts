import { storage as pluginStorage } from "@vendetta/plugin";
import { FluxDispatcher } from "@vendetta/metro/common";
import { findByProps, findStore } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import Settings from "./settings";

export const storage = pluginStorage;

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
  { key: "starter", minMonths: 0 },
  { key: "bronze", minMonths: 1 },
  { key: "silver", minMonths: 3 },
  { key: "gold", minMonths: 6 },
  { key: "platinum", minMonths: 12 },
  { key: "diamond", minMonths: 24 },
  { key: "emerald", minMonths: 36 },
  { key: "ruby", minMonths: 60 },
  { key: "opal", minMonths: 72 },
] as const;

storage.tier ??= "diamond";
storage.customHex ??= "";
storage.includeBoostMax ??= false;
storage.autoDates ??= true;
storage.seed ??= Math.random();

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
    sharedSince,
    createdDate: new Date(createdMs),
    hex,
    colorInt: parseInt(hex.replace("#", ""), 16),
    secondaryInt: parseInt(secondaryHex.replace("#", ""), 16),
  };
}

export const onLoad = () => {
  const unpatches: Array<() => void> = [];
  const { UserStore, UserProfileStore } = getStores();
  const currentUserId = UserStore?.getCurrentUser?.()?.id;

  console.log("[ProfileTierPreview] stores:", {
    hasUserStore: Boolean(UserStore?.getCurrentUser),
    hasUserProfileStore: Boolean(UserProfileStore?.getUserProfile),
    currentUserId,
  });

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

  return () => {
    for (const stop of unpatches) {
      try {
        stop();
      } catch {}
    }
  };
};

export const settings = Settings;
