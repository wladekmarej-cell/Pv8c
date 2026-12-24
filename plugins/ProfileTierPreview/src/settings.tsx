import React from "react";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import {
  BOOST_BADGE_TIERS,
  CUSTOM_BADGES,
  NITRO_BADGE_TIERS,
  emitStoreUpdates,
  initDefaults,
  rerollSeed,
} from "./constants";

const { Forms, General } = (globalThis as any).vendetta.ui.components;
const { ScrollView } = General;
const { FormRow, FormSection, FormSwitchRow, FormRadioRow, FormInput } = Forms;

export default function Settings() {
  useProxy(storage);
  initDefaults();

  type MenuKey = "nitro" | "boost" | "custom" | null;
const [openMenuState, setOpenMenu] = React.useState(null);
const openMenu = openMenuState as MenuKey;

  const selectedNitro =
    NITRO_BADGE_TIERS.find((t) => t.key === storage.nitroBadgeTier)?.label ??
    "Opal (72 mo)";
  const selectedBoost =
    BOOST_BADGE_TIERS.find((t) => t.key === storage.boostBadgeTier)?.label ??
    "Level 9 (24 mo)";
  const selectedCustom =
    CUSTOM_BADGES.find((b) => b.key === storage.customBadge)?.label ?? "None";

  const dateValue = String(storage.sharedSince ?? "2020-01-01").slice(0, 10);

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
      </FormSection>

      <FormSection title="Username & Date">
        <FormInput
          title="Custom username (leave empty for real)"
          placeholder="Your display username"
          value={String(storage.customUsername ?? "")}
          onChangeText={(v: string) => {
            storage.customUsername = v;
            emitStoreUpdates();
          }}
        />
        <FormInput
          title="Badge date (YYYY-MM-DD)"
          placeholder="2020-01-01"
          value={dateValue}
          onChangeText={(v: string) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) {
              storage.sharedSince = `${v.trim()}T00:00:00.000Z`;
              emitStoreUpdates();
            }
          }}
        />
        <FormRow
          label={`Reroll date (${dateValue})`}
          onPress={rerollSeed}
        />
      </FormSection>

      <FormSection title="Badges">
        <FormRow
          label="Nitro Badge"
          subLabel={selectedNitro}
          trailing={FormRow.Arrow}
          onPress={() => setOpenMenu(openMenu === "nitro" ? null : "nitro")}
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
          trailing={FormRow.Arrow}
          onPress={() => setOpenMenu(openMenu === "boost" ? null : "boost")}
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
          trailing={FormRow.Arrow}
          onPress={() => setOpenMenu(openMenu === "custom" ? null : "custom")}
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
