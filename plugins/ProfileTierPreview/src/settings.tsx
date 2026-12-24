import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import { React, ReactNative as RN } from "@vendetta/metro/common";
import { Forms } from "@vendetta/ui/components";
import {
  TIER_KEYS,
  emitStoreUpdates,
  initDefaults,
  rerollSeed,
  type NitroTierKey,
} from "./constants";

export default function Settings() {
  useProxy(storage);
  initDefaults();

  const currentTier = (storage.nitroTier ?? "nitro") as NitroTierKey;

  return (
    <RN.ScrollView style={{ flex: 1, padding: 12 }}>
      <Forms.FormSection title="Profile Tier Preview">
        <Forms.FormSwitch
          label="Enable preview"
          value={Boolean(storage.enabled)}
          onValueChange={(v: boolean) => {
            storage.enabled = v;
            emitStoreUpdates();
          }}
        />
        <Forms.FormSwitch
          label="Include max boost badge"
          value={Boolean(storage.includeBoostMax)}
          onValueChange={(v: boolean) => {
            storage.includeBoostMax = v;
            emitStoreUpdates();
          }}
        />
      </Forms.FormSection>

      <Forms.FormSection title="Nitro Tier">
        {TIER_KEYS.map((tier: NitroTierKey) => (
          <Forms.FormRadioRow
            key={tier}
            label={tier.toUpperCase()}
            selected={currentTier === tier}
            onPress={() => {
              storage.nitroTier = tier;
              emitStoreUpdates();
            }}
          />
        ))}
      </Forms.FormSection>

      <Forms.FormSection title="Actions">
        <Forms.FormRow
          label="Reroll boost/premium date"
          sublabel={String(storage.sharedSince)}
          onPress={() => {
            rerollSeed();
          }}
        />
      </Forms.FormSection>
    </RN.ScrollView>
  );
}
