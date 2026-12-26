import { findByProps, findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import {
  BOOST_BADGE_TIERS,
  CUSTOM_BADGES,
  NITRO_BADGE_TIERS,
  emitStoreUpdates,
  initDefaults,
} from "./constants";
import Settings from "./settings";

const UserStore = findByProps("getCurrentUser", "getUser");
const UserProfileStore = findByStoreName?.("UserProfileStore") ?? findByProps("getUserProfile");
const BadgeDirectoryStore = findByStoreName?.("BadgeDirectoryStore") ?? findByProps("getBadges", "getBadgeById");

function patchBoostCatalogEntry(badge: any) {
  const boostKey = storage.boostBadgeTier ?? "level_9";
  if (!badge || badge.badge_id !== 12 || boostKey === "none") return badge;

  const tiers = Array.isArray(badge.tiers) ? badge.tiers : [];
  const targetIdx = Math.max(0, tiers.findIndex((t: any) => t.key === boostKey));
  const targetTier = tiers[targetIdx] ?? tiers[tiers.length - 1];
  const nowIso = new Date().toISOString();

  const patchedTiers = tiers.map((t: any, i: number) => ({
    ...t,
    owned: i <= targetIdx,
    unlocked: i <= targetIdx,
    locked: false,
    obtained_at: i <= targetIdx ? t.obtained_at || nowIso : undefined,
  }));

  const tierObtainedAt: Record<string, string> = {};
  for (const t of patchedTiers) {
    if (t.owned) tierObtainedAt[t.key] = t.obtained_at || nowIso;
  }

  return {
    ...badge,
    owned: true,
    current_tier: targetTier?.key ?? boostKey,
    next_tier: targetIdx < tiers.length - 1 ? tiers[targetIdx + 1].key : null,
    info_label:
      targetIdx === tiers.length - 1
        ? "Max tier reached • Level 9"
        : `Boosting • ${targetTier?.milestone_text || boostKey}`,
    simple_icon_url: targetTier?.simple_icon_url ?? badge.simple_icon_url,
    simple_icon_raster_url: targetTier?.simple_icon_raster_url ?? badge.simple_icon_raster_url,
    complex_icon_static_url: targetTier?.complex_icon_static_url ?? badge.complex_icon_static_url,
    tier_obtained_at: tierObtainedAt,
    tiers: patchedTiers,
    progress: Array.isArray(badge.progress)
      ? badge.progress.map((p: any) => ({
          ...p,
          current: p.threshold ?? p.current,
          floor: p.threshold ?? p.floor,
          progress_helper_text:
            targetIdx === tiers.length - 1 ? "Max tier reached" : p.progress_helper_text,
        }))
      : badge.progress,
  };
}

function patchCatalogBadge(badge: any) {
  if (!badge || !storage.enabled) return badge;
  let next = patchBoostCatalogEntry(badge);

  const customCfg = CUSTOM_BADGES.find((c) => c.key === storage.customBadge);
  if (customCfg && customCfg.catalogIds.includes(next.badge_id)) {
    next = { ...next, owned: true, hidden: false, has_updates: false };
  }
  return next;
}

function buildProfileBadges() {
  const badges: Array<Record<string, unknown>> = [];
  const customCfg = CUSTOM_BADGES.find((c) => c.key === storage.customBadge);
  if (customCfg) {
    for (const b of customCfg.profileBadges) {
      badges.push({ id: b.id, description: b.description, icon: b.icon, visible: true, hidden: false });
    }
  }

  const nitroCfg =
    NITRO_BADGE_TIERS.find((t) => t.key === storage.nitroBadgeTier) ?? NITRO_BADGE_TIERS[3];
  if (nitroCfg?.id) {
    badges.push({
      id: nitroCfg.id,
      description: nitroCfg.description,
      icon: nitroCfg.icon,
      simple_icon_url: nitroCfg.simpleIconUrl,
      simple_icon_raster_url: nitroCfg.simpleIconRasterUrl,
      link: "https://discord.com/settings/premium",
      visible: true,
      hidden: false,
    });
  }

  const boostCfg = BOOST_BADGE_TIERS.find((t) => t.key === storage.boostBadgeTier);
  if (boostCfg?.id) {
    badges.push({
      id: boostCfg.id,
      description: boostCfg.description,
      icon: boostCfg.icon,
      visible: true,
      hidden: false,
    });
  }

  return badges;
}

let unpatches: Array<() => void> = [];

export default {
  onLoad() {
    initDefaults();
    const uid = UserStore?.getCurrentUser?.()?.id;

    if (UserStore?.getCurrentUser) {
      unpatches.push(
        after("getCurrentUser", UserStore, (_args, res) => {
          if (!storage.enabled || !res || res.id !== uid) return res;
          const nitroCfg =
            NITRO_BADGE_TIERS.find((t) => t.key === storage.nitroBadgeTier) ?? NITRO_BADGE_TIERS[3];
          try {
            if (storage.customUsername) res.username = String(storage.customUsername);
            res.premiumType = nitroCfg.premiumType;
          } catch {}
          return res;
        })
      );
    }

    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
        after("getUserProfile", UserProfileStore, ([id], res) => {
          if (!storage.enabled || !res || id !== uid) return res;
          const nitroCfg =
            NITRO_BADGE_TIERS.find((t) => t.key === storage.nitroBadgeTier) ?? NITRO_BADGE_TIERS[3];
          try {
            res.premiumType = nitroCfg.premiumType;
            res.badges = buildProfileBadges();
          } catch {}
          return res;
        })
      );
    }

    if (BadgeDirectoryStore?.getBadges) {
      unpatches.push(
        after("getBadges", BadgeDirectoryStore, (_args, res) =>
          Array.isArray(res) ? res.map(patchCatalogBadge) : res
        )
      );
    }

    if (BadgeDirectoryStore?.getBadgeById) {
      unpatches.push(
        after("getBadgeById", BadgeDirectoryStore, (_args, res) => patchCatalogBadge(res))
      );
    }

    emitStoreUpdates();
  },

  onUnload() {
    for (const fn of unpatches) {
      try {
        fn();
      } catch {}
    }
    unpatches = [];
    emitStoreUpdates();
  },

  settings: Settings,
};
