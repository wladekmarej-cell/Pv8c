import { Forms, General } from "@vendetta/ui/components";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import {
  TIER_KEYS,
  BADGE_THEME_HEX,
  rerollSeed,
  emitStoreUpdates,
  type NitroTierKey,
} from "./index";

const { ScrollView } = General;
const { FormSection, FormRadioRow, FormSwitchRow, FormInput, FormText } = Forms;

export default () => {
  useProxy(storage);

  const tierKey: NitroTierKey = TIER_KEYS.includes(storage.tier as NitroTierKey)
    ? (storage.tier as NitroTierKey)
    : "diamond";

  const activeHex =
    typeof storage.customHex === "string" && /^#[0-9a-fA-F]{6}$/.test(storage.customHex.trim())
      ? storage.customHex.trim().toUpperCase()
      : BADGE_THEME_HEX[tierKey];

  const update = (key: string, value: any) => {
    storage[key] = value;
    emitStoreUpdates();
  };

  return (
    <ScrollView>
      <FormSection title="Nitro Tier">
        {TIER_KEYS.map((tier) => (
          <FormRadioRow
            key={tier}
            label={`${tier.charAt(0).toUpperCase()}${tier.slice(1)} (${BADGE_THEME_HEX[tier]})`}
            selected={tierKey === tier}
            onPress={() => {
              storage.tier = tier;
              storage.customHex = "";
              emitStoreUpdates();
            }}
          />
        ))}
      </FormSection>

      <FormSection title="Badges & Theme">
        <FormSwitchRow
          label="Show Nitro Badge on Profile"
          value={storage.showNitroBadge ?? true}
          onValueChange={(v: boolean) => update("showNitroBadge", v)}
        />
        <FormSwitchRow
          label="Include Server Boost Level 9 Max"
          subLabel="Adds boost badge & tenure alongside Nitro"
          value={Boolean(storage.includeBoostMax)}
          onValueChange={(v: boolean) => update("includeBoostMax", v)}
        />
        <FormInput
          label="Custom Primary Hex (optional)"
          placeholder={BADGE_THEME_HEX[tierKey]}
          value={storage.customHex ?? ""}
          onChange={(v: string) => update("customHex", v)}
        />
      </FormSection>

      <FormSection title="Tenure & Account Age (2017-2026)">
        <FormSwitchRow
          label="Auto-roll Realistic Dates"
          subLabel="Keeps account creation in 2017-2026 and >= 3 months before Nitro"
          value={Boolean(storage.autoDates)}
          onValueChange={(v: boolean) => update("autoDates", v)}
        />
        <FormRadioRow
          label="Reroll Dates Now"
          subLabel={`Current seed: ${Number(storage.seed ?? 0).toFixed(4)}`}
          selected={false}
          onPress={rerollSeed}
        />
        <FormText>Active color: {activeHex}</FormText>
      </FormSection>
    </ScrollView>
  );
};
