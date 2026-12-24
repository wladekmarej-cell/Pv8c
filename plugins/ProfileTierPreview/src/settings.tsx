import React from "react";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import * as UIComponents from "@vendetta/ui/components";
import {
  TIER_KEYS,
  emitStoreUpdates,
  initDefaults,
  rerollSeed,
  type NitroTierKey,
} from "./constants";

const { Forms, General } = UIComponents as any;
const { ScrollView } = General;
const { FormRow, FormSection, FormSwitchRow, FormRadioRow } = Forms;

export default function Settings() {
  useProxy(storage);
  initDefaults();

  const currentTier = (storage.nitroTier ?? "nitro") as NitroTierKey;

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
        <FormSwitchRow
          label="Include max boost badge"
          value={!!storage.includeBoostMax}
          onValueChange={(v: boolean) => {
            storage.includeBoostMax = v;
            emitStoreUpdates();
          }}
        />
      </FormSection>

      <FormSection title="Nitro Tier">
        {TIER_KEYS.map((tier: NitroTierKey) => (
          <FormRadioRow
            key={tier}
            label={tier.toUpperCase()}
            selected={currentTier === tier}
            onPress={() => {
              storage.nitroTier = tier;
              emitStoreUpdates();
            }}
          />
        ))}
      </FormSection>

      <FormSection title="Actions">
        <FormRow
          label={`Reroll boost/premium date (${String(storage.sharedSince)})`}
          onPress={rerollSeed}
        />
      </FormSection>
    </ScrollView>
  );
}
