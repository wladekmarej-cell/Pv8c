import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import { emitStoreUpdates, initDefaults } from "./constants";
import { CUSTOM_BADGES, emitStoreUpdates, initDefaults } from "./constants";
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
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const OPAL_NITRO = {
@@ -112,71 +102,75 @@ function buildState() {
  };
}

function patchBadges(
  savedBadges: any,
  tier: string,
  dateLabel: string,
  includeBoostMax: boolean
): any {
  const base = Array.isArray(savedBadges)
    ? savedBadges.map((b) => (b && typeof b === "object" ? { ...b } : b))
    : [];

  if (tier === "none") {
    return base.filter(
      (b) =>
        b?.id !== "premium" &&
        !(typeof b?.id === "string" && b.id.startsWith("premium_tenure")) &&
        !(typeof b?.id === "string" && b.id.startsWith("guild_booster"))
    );
  }

  let hasPremium = false;
  const result = base.map((b) => {
    if (
      b &&
      typeof b === "object" &&
      (b.id === "premium" ||
        (typeof b.id === "string" && b.id.startsWith("premium_tenure")))
    ) {
      hasPremium = true;
function getTierIcon(badgeId: number, tierKey: string): { svg?: string; png?: string } {
  if (badgeId === 1 && tierKey === "opal") return { svg: OPAL_NITRO.svg, png: OPAL_NITRO.png };
  if (badgeId === 12 && tierKey === "level_9") return { svg: BOOST_LVL9.svg, png: BOOST_LVL9.png };
  try {
    const bds = findByStoreName("BadgeDirectoryStore");
    const entry = bds?.getBadgeById?.(badgeId);
    const tier = entry?.tiers?.find?.((t: any) => t?.key === tierKey);
    if (tier) {
      return {
        ...b,
        id: tier === "nitro" ? OPAL_NITRO.id : b.id,
        description: `Subscriber since ${dateLabel}`,
        simple_icon_url: tier === "nitro" ? OPAL_NITRO.svg : b.simple_icon_url,
        svg: tier.simple_icon_url,
        png: tier.simple_icon_raster_url,
      };
    }
    return b;
  });
  } catch {}
  return {};
}

  if (!hasPremium) {
    result.push({
      id: tier === "nitro" ? OPAL_NITRO.id : "premium",
function patchBadges(savedBadges: any, dateLabel: string): any {
  const nitroKey = String(storage.nitroBadgeTier ?? "opal");
  const boostKey = String(storage.boostBadgeTier ?? "level_9");
  const customKey = String(storage.customBadge ?? "none");

  const customIds = new Set(CUSTOM_BADGES.map((b) => b.key));
  const base = Array.isArray(savedBadges)
    ? savedBadges
        .filter((b) => {
          const id = String(b?.id ?? "");
          if (id === "premium" || id.startsWith("premium_tenure")) return false;
          if (id.startsWith("guild_booster")) return false;
          if (customIds.has(id as any)) return false;
          return true;
        })
        .map((b) => (b && typeof b === "object" ? { ...b } : b))
    : [];

  if (nitroKey !== "none") {
    const icons = getTierIcon(1, nitroKey);
    base.push({
      id: nitroKey === "opal" ? OPAL_NITRO.id : "premium",
      description: `Subscriber since ${dateLabel}`,
      icon: "7294f50817c5fe9fd98631d230ac2e5d",
      simple_icon_url: tier === "nitro" ? OPAL_NITRO.svg : undefined,
      simple_icon_url: icons.svg,
      link: "https://discord.com/settings/premium",
    });
  }

  if (tier === "nitro" && includeBoostMax) {
    const filtered = result.filter(
      (b) => !(typeof b?.id === "string" && b.id.startsWith("guild_booster"))
    );
    filtered.push({
      id: BOOST_LVL9.id,
  if (boostKey !== "none") {
    const icons = getTierIcon(12, boostKey);
    base.push({
      id: boostKey === "level_9" ? BOOST_LVL9.id : `guild_booster_${boostKey}`,
      description: `Server boosting since ${dateLabel}`,
      icon: BOOST_LVL9.iconHash,
      simple_icon_url: BOOST_LVL9.svg,
      simple_icon_url: icons.svg,
      link: "https://discord.com/settings/premium",
    });
    return filtered;
  }

  return result.filter(
    (b) => !(typeof b?.id === "string" && b.id.startsWith("guild_booster"))
  );
  if (customKey !== "none") {
    const customDef = CUSTOM_BADGES.find((b) => b.key === customKey);
    if (customDef && "icon" in customDef) {
      base.push({
        id: customDef.key,
        description: customDef.description,
        icon: customDef.icon,
      });
    }
  }

  return base;
}

function patchProfile(profile: any, targetId?: string) {
@@ -197,27 +191,20 @@ function patchProfile(profile: any, targetId?: string) {
  }

  const state = buildState();
  const tier = String(storage.nitroTier ?? "nitro");
  const isFullNitro = tier === "nitro";
  const isNone = tier === "none";
  const isNone = storage.nitroBadgeTier === "none";
  const hasBoost = storage.boostBadgeTier !== "none";

  const patch = {
    premiumType: isNone ? 0 : tier === "basic" ? 1 : 2,
    premiumType: isNone ? 0 : 2,
    premiumSince: isNone ? null : state.sharedSince,
    premiumGuildSince:
      isFullNitro && storage.includeBoostMax ? state.sharedSince : null,
    accentColor: isFullNitro ? state.colorInt : saved.accentColor,
    themeColors: isFullNitro
    premiumGuildSince: hasBoost ? state.sharedSince : null,
    accentColor: !isNone ? state.colorInt : saved.accentColor,
    themeColors: !isNone
      ? [state.colorInt, state.secondaryInt]
      : Array.isArray(saved.themeColors)
        ? [...saved.themeColors]
        : saved.themeColors,
    badges: patchBadges(
      saved.badges,
      tier,
      state.dateLabel,
      !!storage.includeBoostMax
    ),
    badges: patchBadges(saved.badges, state.dateLabel),
  };

  try {
@@ -231,60 +218,63 @@ function patchDirectoryBadge(badge: any) {
  if (!badge || typeof badge !== "object" || storage.enabled === false) {
    return badge;
  }
  const tier = String(storage.nitroTier ?? "nitro");
  const state = buildState();
  const nitroKey = String(storage.nitroBadgeTier ?? "opal");
  const boostKey = String(storage.boostBadgeTier ?? "level_9");

  if (badge.badge_id === 1) {
    if (tier === "none") return { ...badge, owned: false, hidden: true };
    if (tier === "nitro") {
      return {
        ...badge,
        owned: true,
        hidden: false,
        rarity: 5,
        current_tier: "opal",
        next_tier: null,
        obtained_at: state.sharedSince,
        info_label: `Subscriber since ${state.shortDateLabel}`,
        simple_icon_url: OPAL_NITRO.svg,
        simple_icon_raster_url: OPAL_NITRO.png,
      };
    }
    if (nitroKey === "none") return { ...badge, owned: false, hidden: true };
    const tier = badge.tiers?.find?.((t: any) => t?.key === nitroKey);
    return {
      ...badge,
      owned: true,
      hidden: false,
      rarity: tier?.rarity ?? 5,
      current_tier: nitroKey,
      next_tier: null,
      obtained_at: state.sharedSince,
      info_label: `Subscriber since ${state.shortDateLabel}`,
      simple_icon_url: tier?.simple_icon_url ?? OPAL_NITRO.svg,
      simple_icon_raster_url: tier?.simple_icon_raster_url ?? OPAL_NITRO.png,
    };
  }

  if (badge.badge_id === 12) {
    if (tier === "nitro" && storage.includeBoostMax) {
      return {
        ...badge,
        owned: true,
        hidden: false,
        rarity: 5,
        current_tier: "level_9",
        next_tier: null,
        obtained_at: state.sharedSince,
        info_label: `Boosting since ${state.shortDateLabel}`,
        simple_icon_url: BOOST_LVL9.svg,
        simple_icon_raster_url: BOOST_LVL9.png,
      };
    }
    return { ...badge, hidden: true };
    if (boostKey === "none") return { ...badge, hidden: true };
    const tier = badge.tiers?.find?.((t: any) => t?.key === boostKey);
    return {
      ...badge,
      owned: true,
      hidden: false,
      rarity: tier?.rarity ?? 5,
      current_tier: boostKey,
      next_tier: null,
      obtained_at: state.sharedSince,
      info_label: `Boosting since ${state.shortDateLabel}`,
      simple_icon_url: tier?.simple_icon_url ?? BOOST_LVL9.svg,
      simple_icon_raster_url: tier?.simple_icon_raster_url ?? BOOST_LVL9.png,
    };
  }

  return badge;
}

function patchUsername(user: any) {
  if (!user || typeof user !== "object" || storage.enabled === false) return user;
  const custom = String(storage.customUsername ?? "").trim();
  if (!custom) return user;
  const UserStore = findByStoreName("UserStore");
  const currentId = UserStore?.getCurrentUser?.()?.id;
  if (currentId && user.id !== currentId) return user;
  return { ...user, username: custom, globalName: custom };
}

export default {
  onLoad: () => {
    initDefaults();
    const UserProfileStore = findByStoreName("UserProfileStore");
    const BadgeDirectoryStore = findByStoreName("BadgeDirectoryStore");
    const UserStore = findByStoreName("UserStore");

    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
@@ -321,41 +311,40 @@ export default {
      );
    }

    if (UserStore?.getCurrentUser) {
      unpatches.push(
        after("getCurrentUser", UserStore, (_args, res) => patchUsername(res))
      );
    }

    if (UserStore?.getUser) {
      unpatches.push(
        after("getUser", UserStore, (_args, res) => patchUsername(res))
      );
    }

    const bunnyJsx = ((globalThis as any).bunny ?? (window as any)?.bunny)?.api?.react?.jsx;
    
    if (bunnyJsx?.onJsxCreate) {
      const patchBadgeElement = (_component: any, ret: any) => {
        if (!ret?.props || storage.enabled === false) return;
        const id = String(ret.props.id ?? "");
        const state = buildState();
        const tier = String(storage.nitroTier ?? "nitro");

        if (
          tier === "nitro" &&
          (id === "premium" || id === OPAL_NITRO.id)
        ) {
          ret.props.source = { uri: OPAL_NITRO.png };
        if (id === "premium" || id === OPAL_NITRO.id) {
          const icons = getTierIcon(1, String(storage.nitroBadgeTier ?? "opal"));
          if (icons.png) ret.props.source = { uri: icons.png };
          ret.props.label = `Subscriber since ${state.dateLabel}`;
        } else if (
          tier === "nitro" &&
          storage.includeBoostMax &&
          id === BOOST_LVL9.id
        ) {
          ret.props.source = { uri: BOOST_LVL9.png };
        } else if (id.startsWith("guild_booster")) {
          const icons = getTierIcon(12, String(storage.boostBadgeTier ?? "level_9"));
          if (icons.png) ret.props.source = { uri: icons.png };
          ret.props.label = `Server boosting since ${state.dateLabel}`;
        }
      };

      const stopProfileBadge = bunnyJsx.onJsxCreate(
        "ProfileBadge",
        patchBadgeElement
      );
      const stopProfileBadge = bunnyJsx.onJsxCreate("ProfileBadge", patchBadgeElement);
      if (typeof stopProfileBadge === "function") unpatches.push(stopProfileBadge);

      const stopRenderBadge = bunnyJsx.onJsxCreate(
        "RenderBadge",
        patchBadgeElement
      );
      const stopRenderBadge = bunnyJsx.onJsxCreate("RenderBadge", patchBadgeElement);
      if (typeof stopRenderBadge === "function") unpatches.push(stopRenderBadge);
    }
