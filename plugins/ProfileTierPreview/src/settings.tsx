import React from "react";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import {
  BOOST_BADGE_TIERS,
  CUSTOM_BADGES,
  NITRO_BADGE_TIERS,
  emitStoreUpdates,
  initDefaults,
} from "./constants";

const { Forms, General } = (globalThis as any).vendetta.ui.components;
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

  const [openMenuState, setOpenMenu] = React.useState(null);
  const openMenu = openMenuState as MenuKey;

  const [usernameDraft, setUsernameDraft] = React.useState(
    String(storage.customUsername ?? "")
  );

  const emitTimerRef = React.useRef(null as any);
  const scheduleEmit = () => {
    if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    emitTimerRef.current = setTimeout(() => emitStoreUpdates(), 350);
  };

  React.useEffect(() => {
    return () => {
      if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    };
  }, []);

  const commitUsername = (value?: string) => {
    storage.customUsername = String(value ?? usernameDraft).trim().replace(/^@+/, "");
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
          onPress={() => setOpenMenu((openMenu === "nitro" ? null : "nitro") as any)}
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
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="Boosting Badge"
          subLabel={selectedBoost}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "boost" ? null : "boost") as any)}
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
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="Custom Badge"
          subLabel={selectedCustom}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "custom" ? null : "custom") as any)}
        />
        {openMenu === "custom" &&
          CUSTOM_BADGES.map((badge) => (
            <FormRadioRow
              key={badge.key}
              label={badge.label}
              selected={storage.customBadge === badge.key}
              onPress={() => {
                storage.customBadge = badge.key;
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}
      </FormSection>
    </ScrollView>
  );
}
