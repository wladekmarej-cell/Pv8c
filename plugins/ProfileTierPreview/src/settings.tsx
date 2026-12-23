import React from "react";
import { ScrollView, View } from "react-native";
import { Forms } from "@vendetta/ui/components";
import { useProxy } from "@vendetta/storage";
import {
  storage,
  TIER_KEYS,
  BADGE_THEME_HEX,
  rerollSeed,
  type NitroTierKey,
} from "./index";

const { FormSection, FormRadioRow, FormSwitchRow, FormInput, FormText } = Forms;

export default function Settings() {
  useProxy(storage);

  const tierKey: NitroTierKey = TIER_KEYS.includes(storage.tier as NitroTierKey)
    ? (storage.tier as NitroTierKey)
    : "diamond";
  const activeHex =
    typeof storage.customHex === "string" && /^#[0-9a-fA-F]{6}$/.test(storage.customHex.trim())
      ? storage.customHex.trim().toUpperCase()
      : BADGE_THEME_HEX[tierKey];

  return (
    <ScrollView style={{ flex: 1, padding: 12 }}>
      <FormSection title="Nitro Tier">
        {TIER_KEYS.map((tier) => (
          <FormRadioRow
            key={tier}
            label={`${tier.charAt(0).toUpperCase()}${tier.slice(1)} (${BADGE_THEME_HEX[tier]})`}
            selected={tierKey === tier}
            onPress={() => {
              storage.tier = tier;
              storage.customHex = "";
            }}
          />
        ))}
      </FormSection>

      <FormSection title="Theme & Boost">
        <FormInput
          label="Custom Primary Hex (optional)"
          placeholder={BADGE_THEME_HEX[tierKey]}
          value={storage.customHex ?? ""}
          onChange={(v: string) => {
            storage.customHex = v;
          }}
        />
        <FormSwitchRow
          label="Include Server Boost Level 9 Max"
          subLabel="Shows boost tenure alongside Nitro when eligible"
          value={Boolean(storage.includeBoostMax)}
          onValueChange={(v: boolean) => {
            storage.includeBoostMax = v;
          }}
        />
      </FormSection>

      <FormSection title="Tenure & Account Age (2017-2026)">
        <FormSwitchRow
          label="Auto-roll Realistic Dates"
          subLabel="Keeps account creation in 2017-2026 and >= 3 months before Nitro"
          value={Boolean(storage.autoDates)}
          onValueChange={(v: boolean) => {
            storage.autoDates = v;
          }}
        />
        <FormRadioRow
          label="Reroll Dates Now"
          subLabel={`Current seed: ${Number(storage.seed ?? 0).toFixed(4)}`}
          selected={false}
          onPress={rerollSeed}
        />
        <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
          <FormText>Active color: {activeHex}</FormText>
        </View>
      </FormSection>
    </ScrollView>
  );
}
