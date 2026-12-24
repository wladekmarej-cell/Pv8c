import React from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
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
    <ScrollView style={{ flex: 1, padding: 12 }}>
      <Forms.FormSection title="Profile Tier Preview">
        <Forms.FormSwitchRow
          label="Enable preview"
          value={Boolean(storage.enabled)}
          onValueChange={(v: boolean) => {
            storage.enabled = v;
            emitStoreUpdates();
          }}
        />
        <Forms.FormSwitchRow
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
        <View style={{ paddingVertical: 6 }}>
          <TouchableOpacity onPress={rerollSeed}>
            <Forms.FormText>
              Reroll boost/premium date ({String(storage.sharedSince)})
            </Forms.FormText>
          </TouchableOpacity>
        </View>
      </Forms.FormSection>
    </ScrollView>
  );
}
