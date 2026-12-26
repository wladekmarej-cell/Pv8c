import React, { useEffect, useRef, useState } from "react";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import { Forms, General } from "@vendetta/ui/components";
import {
  BOOST_BADGE_TIERS,
  CUSTOM_BADGES,
  NITRO_BADGE_TIERS,
  emitStoreUpdates,
  initDefaults,
} from "./constants";

const { ScrollView, View, Text, TextInput: RNTextInput } = General;
const { FormRow, FormSection, FormSwitchRow, FormRadioRow, FormArrow } = Forms;

type MenuKey = "nitro" | "boost" | "custom" | null;

function renderArrow() {
  const ArrowComp = FormArrow ?? FormRow?.Arrow;
  return typeof ArrowComp === "function" ? <ArrowComp /> : undefined;
}

function PlainUsernameField(props: {
  value: string;
  onChangeText: (v: string) => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
}) {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
      <Text style={{ fontSize: 12, opacity: 0.75, marginBottom: 6 }}>
        Custom username (leave empty for real)
      </Text>
      <RNTextInput
        placeholder="e.g. your_handle"
        autoCapitalize="none"
        autoCorrect={false}
        value={props.value}
        onChangeText={props.onChangeText}
        onBlur={props.onBlur}
        onSubmitEditing={props.onSubmitEditing}
        style={{
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: "rgba(128, 128, 128, 0.35)",
        }}
      />
    </View>
  );
}

export default function Settings() {
  useProxy(storage);
  initDefaults();

  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [usernameDraft, setUsernameDraft] = useState<string>(
    String(storage.customUsername ?? "")
  );

  const emitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleEmit = () => {
    if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    emitTimerRef.current = setTimeout(() => emitStoreUpdates(), 350);
  };

  useEffect(() => {
    return () => {
      if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    };
  }, []);

  const commitUsername = (value?: string) => {
    if (emitTimerRef.current) {
      clearTimeout(emitTimerRef.current);
      emitTimerRef.current = null;
    }
    const cleaned = String(value ?? usernameDraft).trim().replace(/^@+/, "");
    storage.customUsername = cleaned;
    setUsernameDraft(cleaned);
    emitStoreUpdates();
  };

  const selectedNitro =
    NITRO_BADGE_TIERS.find((t) => t.key === storage.nitroBadgeTier)?.label ?? "Opal (72 mo)";
  const selectedBoost =
    BOOST_BADGE_TIERS.find((t) => t.key === storage.boostBadgeTier)?.label ?? "Level 9 (24 mo)";
  const selectedCustom =
    CUSTOM_BADGES.find((b) => b.key === storage.customBadge)?.label ?? "None";

  return (
    <ScrollView>
      <FormSection title="Profile Tier Preview">
        <FormSwitchRow
          label="Enable preview"
          value={!!storage.enabled}
          onValueChange={(v: boolean) => {
            storage.enabled = v;
            emitStoreUpdates();
          }}
        />
        <PlainUsernameField
          value={usernameDraft}
          onChangeText={(v: string) => {
            setUsernameDraft(v);
            storage.customUsername = v.replace(/^@+/, "");
            scheduleEmit();
          }}
          onBlur={() => commitUsername()}
          onSubmitEditing={() => commitUsername()}
        />
      </FormSection>

      <FormSection title="Badges">
        <FormRow
          label="Nitro Badge"
          subLabel={selectedNitro}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((cur) => (cur === "nitro" ? null : "nitro"))}
        />
        {openMenu === "nitro" &&
          NITRO_BADGE_TIERS.map((tier) => (
            <FormRadioRow
              key={tier.key}
              label={tier.label}
              selected={storage.nitroBadgeTier === tier.key}
              onPress={() => {
                storage.nitroBadgeTier = tier.key;
                storage.nitroTier = tier.key === "none" ? "none" : "nitro";
                setOpenMenu(null);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="Boosting Badge"
          subLabel={selectedBoost}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((cur) => (cur === "boost" ? null : "boost"))}
        />
        {openMenu === "boost" &&
          BOOST_BADGE_TIERS.map((tier) => (
            <FormRadioRow
              key={tier.key}
              label={tier.label}
              selected={storage.boostBadgeTier === tier.key}
              onPress={() => {
                storage.boostBadgeTier = tier.key;
                storage.includeBoostMax = tier.key !== "none";
                setOpenMenu(null);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="Custom Badge"
          subLabel={selectedCustom}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((cur) => (cur === "custom" ? null : "custom"))}
        />
        {openMenu === "custom" &&
          CUSTOM_BADGES.map((badge) => (
            <FormRadioRow
              key={badge.key}
              label={badge.label}
              selected={storage.customBadge === badge.key}
              onPress={() => {
                storage.customBadge = badge.key;
                setOpenMenu(null);
                emitStoreUpdates();
              }}
            />
          ))}
      </FormSection>
    </ScrollView>
  );
}
```[span_9](start_span)[span_9](end_span)

### `plugins/ProfileTierPreview/src/index.ts`
```ts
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
