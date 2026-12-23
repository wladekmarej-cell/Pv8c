const MS_PER_DAY = 86_400_000;
const DAYS_PER_MONTH = 30.4375;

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
    (minMo + 1 + Math.random() * Math.max(0.5, maxMo - minMo - 1.2)).toFixed(2),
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
  const currentMonths = Math.round(sharedMonths);
  const remainingMonths = next ? Math.max(1, next.minMonths - currentMonths) : 0;

  return {
    tier: tier.key,
    sharedMonths,
    sharedSince,
    createdDate: new Date(createdMs),
    hex,
    colorInt,
    progressText: next
      ? `${remainingMonths} more month${remainingMonths === 1 ? "" : "s"}`
      : "Max tier reached",
  };
}

// Podmień importy na właściwe dla Twojego builda Revenge (np. @revenge-mod/patcher / metro)
type PatchFn = (
  target: Record<string, unknown>,
  method: string,
  cb: (args: unknown[], res: unknown) => unknown,
) => () => void;

function tryGetRevengeApis(): {
  after?: PatchFn;
  stores?: Record<string, Record<string, unknown>>;
} {
  const g = globalThis as Record<string, unknown>;
  const revenge = (g.revenge ?? g.Revenge ?? g.vendetta) as
    | {
        patcher?: { after?: PatchFn };
        metro?: { findStore?: (n: string) => Record<string, unknown> };
      }
    | undefined;
  return {
    after: revenge?.patcher?.after,
    stores: {
      UserStore: revenge?.metro?.findStore?.("UserStore") ?? {},
      UserProfileStore: revenge?.metro?.findStore?.("UserProfileStore") ?? {},
    },
  };
}

let unpatches: Array<() => void> = [];

export const onLoad = () => {
  const state = buildState();
  unpatches = [];
  const { after, stores } = tryGetRevengeApis();

  const userStore = stores?.UserStore;
  if (after && userStore && typeof userStore.getCurrentUser === "function") {
    unpatches.push(
      after(userStore, "getCurrentUser", (_args, res) => {
        if (!res || typeof res !== "object") return res;
        return {
          ...(res as Record<string, unknown>),
          premiumType: 2,
          accentColor: state.colorInt,
          bannerColor: state.hex,
          createdAt: state.createdDate,
        };
      }),
    );
  }

  const profileStore = stores?.UserProfileStore;
  if (after && profileStore && typeof profileStore.getUserProfile === "function") {
    unpatches.push(
      after(profileStore, "getUserProfile", (_args, res) => {
        if (!res || typeof res !== "object") return res;
        return {
          ...(res as Record<string, unknown>),
          premiumType: 2,
          premiumSince: state.sharedSince,
          premiumGuildSince: INCLUDE_BOOST_MAX ? state.sharedSince : null,
          accentColor: state.colorInt,
          themeColors: [state.colorInt, state.colorInt],
        };
      }),
    );
  }
};

export const onUnload = () => {
  for (const stop of unpatches) {
    try {
      stop();
    } catch {}
  }
  unpatches = [];
};

export default { onLoad, onUnload };
