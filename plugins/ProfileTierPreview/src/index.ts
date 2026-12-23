import { FluxDispatcher } from "@vendetta/metro/common";
import { findByProps, findStore } from "@vendetta/metro";
import { after } from "@vendetta/patcher";

const MS_PER_DAY = 86_400_000;
const DAYS_PER_MONTH = 30.4375;

// Change tier here before rebuilding:
// "gold" | "platinum" | "diamond" | "emerald" | "ruby" | "opal"
const ACTIVE_NITRO_TIER: keyof typeof BADGE_THEME_HEX = "diamond";
const INCLUDE_BOOST_MAX = false;

const BADGE_THEME_HEX = {
  gold: "#F5B82E",
  platinum: "#C7D2DE",
  diamond: "#5FD1F9",
  emerald: "#18C97E",
  ruby: "#E0115F",
  opal: "#B388FF",
} as const;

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

function addMonths(base: Date, months: number): Date {
  const d = new Date(base.getTime());
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}

function buildState(now = new Date()) {
  const idx = Math.max(0, NITRO_TIERS.findIndex((t) => t.key === ACTIVE_NITRO_TIER));
  const tier = NITRO_TIERS[idx];
  const next = idx < NITRO_TIERS.length - 1 ? NITRO_TIERS[idx + 1] : null;

  const minMo = tier.minMonths;
  const maxMo = next ? next.minMonths - 1 : minMo + 12;
  const sharedMonths = Number(
    (minMo + 1 + Math.random() * Math.max(0.5, maxMo - minMo - 1.2)).toFixed(2)
  );

  const whole = Math.floor(sharedMonths);
  const extraDays = Math.round((sharedMonths - whole) * DAYS_PER_MONTH);
  const sharedSince = new Date(addMonths(now, -whole).getTime() - extraDays * MS_PER_DAY);

  const earliestMs = Date.UTC(2017, 0, 1);
  const latestAllowedMs = addMonths(sharedSince, -3).getTime();
  const createdMs =
    latestAllowedMs <= earliestMs
      ? earliestMs
      : Math.floor(earliestMs + Math.random() * (latestAllowedMs - earliestMs));

  const hex = BADGE_THEME_HEX[ACTIVE_NITRO_TIER] ?? "#5FD1F9";
  const colorInt = parseInt(hex.replace("#", ""), 16);
  const secondaryHex = shadeHex(hex, 0.55);
  const secondaryInt = parseInt(secondaryHex.replace("#", ""), 16);

  return {
    tier: tier.key,
    sharedMonths,
    sharedSince,
    createdDate: new Date(createdMs),
    hex,
    colorInt,
    secondaryInt,
  };
}

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 0xff) * factor);
  const g = clamp(((n >> 8) & 0xff) * factor);
  const b = clamp((n & 0xff) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

function patchObjectInPlace(
  target: Record<string, unknown>,
  patch: Record<string, unknown>
) {
  for (const [key, value] of Object.entries(patch)) {
    try {
      Object.defineProperty(target, key, {
        value,
        configurable: true,
        writable: true,
      });
    } catch {
      target[key] = value;
    }
  }
}

export const onLoad = () => {
  const state = buildState();
  const unpatches: Array<() => void> = [];

  const UserStore =
    findStore?.("UserStore") ?? findByProps?.("getCurrentUser", "getUser");
  const UserProfileStore =
    findStore?.("UserProfileStore") ?? findByProps?.("getUserProfile");

  const currentUserId = UserStore?.getCurrentUser?.()?.id;

  if (UserStore?.getCurrentUser) {
    unpatches.push(
      after("getCurrentUser", UserStore, (_args, user) => {
        if (!user || (currentUserId && user.id !== currentUserId)) return user;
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
      after("getUserProfile", UserProfileStore, (_args, profile) => {
        const targetId = _args?.[0];
        if (!profile || (currentUserId && targetId && targetId !== currentUserId)) {
          return profile;
        }
        patchObjectInPlace(profile as Record<string, unknown>, {
          premiumType: 2,
          premiumSince: state.sharedSince,
          premiumGuildSince: INCLUDE_BOOST_MAX ? state.sharedSince : null,
          accentColor: state.colorInt,
          themeColors: [state.colorInt, state.secondaryInt],
        });
        return profile;
      })
    );
  }

  try {
    UserStore?.emitChange?.();
    UserProfileStore?.emitChange?.();
    FluxDispatcher?.dispatch?.({ type: "CONNECTION_OPEN_SUPPLEMENTAL" });
  } catch {
    // Ignore if the mobile Flux store rejects synthetic dispatches
  }

  return () => {
    for (const stop of unpatches) {
      try {
        stop();
      } catch {
        // Ignore cleanup errors on reload
      }
    }
  };
};
