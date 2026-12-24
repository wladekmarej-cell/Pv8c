import React from "react";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import {
  BADGE_MODES,
  BOOST_TIERS,
  EXTRA_BADGES,
  HYPESQUAD_HOUSES,
  NITRO_TIERS,
  emitStoreUpdates,
  initDefaults,
} from "./constants";

const { Forms, General } = (globalThis as any).vendetta.ui.components;
const { ScrollView } = General;
const { FormRow, FormSection, FormSwitchRow, FormRadioRow, FormArrow, TextInput, RNTextInput } = Forms;

type MenuKey = "mode" | "nitro" | "boost" | "house" | "extra" | null;

function renderArrow() {
  const ArrowComp = FormArrow ?? FormRow?.Arrow;
  return typeof ArrowComp === "function" ? <ArrowComp /> : undefined;
}

function TextField(props: {
  label: string;
  placeholder: string;
  value: string;
  onCommit: (val: string) => void;
}) {
  const [draft, setDraft] = React.useState(props.value);
  React.useEffect(() => {
    setDraft(props.value);
  }, [props.value]);

  const InputComp = TextInput ?? RNTextInput;
  if (typeof InputComp !== "function") {
    return <FormRow label={props.label} subLabel={props.value || props.placeholder} />;
  }

  return (
    <FormSection title={props.label}>
      <InputComp
        placeholder={props.placeholder}
        value={draft}
        onChangeText={(v: string) => {
          setDraft(v);
          props.onCommit(v);
        }}
        onBlur={() => props.onCommit(draft)}
        onSubmitEditing={() => props.onCommit(draft)}
      />
    </FormSection>
  );
}

export default function Settings() {
  useProxy(storage);
  initDefaults();

  const [openMenuState, setOpenMenu] = React.useState(null);
  const openMenu = openMenuState as MenuKey;

  const extraList = String(storage.extraBadges ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleExtraBadge = (key: string) => {
    const next = new Set(extraList);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    storage.extraBadges = [...next].join(", ");
    emitStoreUpdates();
  };

  const labelFor = (list: readonly { key: string; label: string }[], key: unknown, fallback: string) =>
    list.find((i) => i.key === String(key ?? ""))?.label ?? fallback;

  return (
    <ScrollView>
      <FormSection title="Local Profile Customizer">
        <FormSwitchRow
          label="Enable spoofing"
          value={!!storage.enabled}
          onValueChange={(v: boolean) => {
            storage.enabled = v;
            emitStoreUpdates();
          }}
        />
        <FormRow
          label="Badge visibility mode"
          subLabel={labelFor(BADGE_MODES, storage.badgeMode, "Keep real")}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "mode" ? null : "mode") as any)}
        />
        {openMenu === "mode" &&
          BADGE_MODES.map((m) => (
            <FormRadioRow
              key={m.key}
              label={m.label}
              selected={storage.badgeMode === m.key}
              onPress={() => {
                storage.badgeMode = m.key;
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}
      </FormSection>

      <TextField
        label="Copy from @username or userId (cached)"
        placeholder="e.g. @username or 123456789"
        value={String(storage.copyFromHandle ?? "")}
        onCommit={(v) => {
          storage.copyFromHandle = v;
          emitStoreUpdates();
        }}
      />

      <TextField
        label="Custom username"
        placeholder="Leave blank to keep real"
        value={String(storage.customUsername ?? "")}
        onCommit={(v) => {
          storage.customUsername = v.replace(/^@+/, "");
          emitStoreUpdates();
        }}
      />

      <TextField
        label="Custom display name"
        placeholder="Leave blank to keep real"
        value={String(storage.customDisplayName ?? "")}
        onCommit={(v) => {
          storage.customDisplayName = v;
          emitStoreUpdates();
        }}
      />

      <TextField
        label="Custom bio"
        placeholder="Leave blank to keep real"
        value={String(storage.customBio ?? "")}
        onCommit={(v) => {
          storage.customBio = v;
          emitStoreUpdates();
        }}
      />

      <TextField
        label="Join date (YYYY-MM-DD)"
        placeholder="e.g. 2017-01-01"
        value={String(storage.customCreatedAt ?? "")}
        onCommit={(v) => {
          storage.customCreatedAt = v.trim();
          emitStoreUpdates();
        }}
      />

      <FormSection title="Badges & Tiers">
        <FormRow
          label="Nitro badge tier"
          subLabel={labelFor(NITRO_TIERS, storage.nitroBadgeTier, "Auto / Don't spoof")}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "nitro" ? null : "nitro") as any)}
        />
        {openMenu === "nitro" &&
          NITRO_TIERS.map((t) => (
            <FormRadioRow
              key={t.key}
              label={t.label}
              selected={storage.nitroBadgeTier === t.key}
              onPress={() => {
                storage.nitroBadgeTier = t.key;
                storage.nitroTier = t.key === "keep" ? "keep" : "2";
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="Server Boost tier"
          subLabel={labelFor(BOOST_TIERS, storage.boostBadgeTier, "Auto / Don't spoof")}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "boost" ? null : "boost") as any)}
        />
        {openMenu === "boost" &&
          BOOST_TIERS.map((t) => (
            <FormRadioRow
              key={t.key}
              label={t.label}
              selected={storage.boostBadgeTier === t.key}
              onPress={() => {
                storage.boostBadgeTier = t.key;
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="HypeSquad house"
          subLabel={labelFor(HYPESQUAD_HOUSES, storage.hypesquadHouse, "None")}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "house" ? null : "house") as any)}
        />
        {openMenu === "house" &&
          HYPESQUAD_HOUSES.map((h) => (
            <FormRadioRow
              key={h.key}
              label={h.label}
              selected={storage.hypesquadHouse === h.key}
              onPress={() => {
                storage.hypesquadHouse = h.key;
                setOpenMenu(null as any);
                emitStoreUpdates();
              }}
            />
          ))}

        <FormRow
          label="Extra badges"
          subLabel={extraList.length ? extraList.join(", ") : "None"}
          trailing={renderArrow()}
          onPress={() => setOpenMenu((openMenu === "extra" ? null : "extra") as any)}
        />
        {openMenu === "extra" &&
          EXTRA_BADGES.map((b) => (
            <FormRadioRow
              key={b.key}
              label={b.label}
              selected={extraList.includes(b.key)}
              onPress={() => toggleExtraBadge(b.key)}
            />
          ))}
      </FormSection>
    </ScrollView>
  );
}
