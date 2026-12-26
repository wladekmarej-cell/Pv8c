import React, { useEffect, useRef, useState } from "react";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import { Forms, General } from "@vendetta/ui/components";
import {
  BADGE_GROUP_LABELS,
  BOOST_BADGE_TIERS,
  CUSTOM_BADGES,
  DEFAULT_BADGE_ORDER,
  NITRO_BADGE_TIERS,
  emitStoreUpdates,
  getBadgeOrder,
  initDefaults,
  type BadgeGroupKey,
} from "./constants";

const { ScrollView, View, Text, TouchableOpacity, TextInput: RNTextInput } = General;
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

function OrderControls(props: {
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const canUp = props.index > 0;
  const canDown = props.index < props.total - 1;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <TouchableOpacity
        disabled={!canUp}
        onPress={props.onMoveUp}
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: "rgba(128, 128, 128, 0.4)",
          opacity: canUp ? 1 : 0.35,
        }}
      >
        <Text style={{ fontSize: 12 }}>Up</Text>
      </TouchableOpacity>
      <TouchableOpacity
        disabled={!canDown}
        onPress={props.onMoveDown}
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: "rgba(128, 128, 128, 0.4)",
          opacity: canDown ? 1 : 0.35,
        }}
      >
        <Text style={{ fontSize: 12 }}>Down</Text>
      </TouchableOpacity>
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

  const emitTimerRef = useRef<any>(null);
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

  const badgeOrder = getBadgeOrder();
  const moveGroup = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= badgeOrder.length) return;
    const next = [...badgeOrder];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    storage.badgeOrder = next;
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

      <FormSection title="Badge Order (1st to Last)">
        {badgeOrder.map((group: BadgeGroupKey, idx: number) => (
          <FormRow
            key={group}
            label={`${idx + 1}. ${BADGE_GROUP_LABELS[group]}`}
            trailing={
              <OrderControls
                index={idx}
                total={badgeOrder.length}
                onMoveUp={() => moveGroup(idx, -1)}
                onMoveDown={() => moveGroup(idx, 1)}
              />
            }
          />
        ))}
        <FormRow
          label="Reset order to default"
          subLabel="Custom → Nitro → Boosting"
          onPress={() => {
            storage.badgeOrder = [...DEFAULT_BADGE_ORDER];
            emitStoreUpdates();
          }}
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

      <FormSection title="Legacy Catalog Unlocks">
        <FormSwitchRow
          label="Discord Partner (badge_id: 2)"
          value={!!storage.unlockPartner}
          onValueChange={(v: boolean) => {
            storage.unlockPartner = v;
            emitStoreUpdates();
          }}
        />
        <FormSwitchRow
          label="HypeSquad Events (badge_id: 4)"
          value={!!storage.unlockHse}
          onValueChange={(v: boolean) => {
            storage.unlockHse = v;
            emitStoreUpdates();
          }}
        />
        <FormSwitchRow
          label="Early Supporter (badge_id: 11)"
          value={!!storage.unlockEarlySupporter}
          onValueChange={(v: boolean) => {
            storage.unlockEarlySupporter = v;
            emitStoreUpdates();
          }}
        />
      </FormSection>
    </ScrollView>
  );
}
