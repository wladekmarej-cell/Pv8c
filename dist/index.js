vendetta => {
"use strict";
var __profileTierPreview = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default,
    onLoad: () => onLoad,
    onUnload: () => onUnload
  });
  var MS_PER_DAY = 864e5;
  var DAYS_PER_MONTH = 30.4375;
  var ACTIVE_NITRO_TIER = "diamond";
  var INCLUDE_BOOST_MAX = false;
  var BADGE_THEME_HEX = {
    gold: "#F5B82E",
    platinum: "#C7D2DE",
    diamond: "#5FD1F9",
    emerald: "#18C97E",
    ruby: "#E0115F",
    opal: "#B388FF"
  };
  var NITRO_TIERS = [
    { key: "starter", minMonths: 0 },
    { key: "bronze", minMonths: 1 },
    { key: "silver", minMonths: 3 },
    { key: "gold", minMonths: 6 },
    { key: "platinum", minMonths: 12 },
    { key: "diamond", minMonths: 24 },
    { key: "emerald", minMonths: 36 },
    { key: "ruby", minMonths: 60 },
    { key: "opal", minMonths: 72 }
  ];
  function addMonths(base, months) {
    const d = new Date(base.getTime());
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + months);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return d;
  }
  function buildState(now = /* @__PURE__ */ new Date()) {
    const idx = Math.max(0, NITRO_TIERS.findIndex((t) => t.key === ACTIVE_NITRO_TIER));
    const tier = NITRO_TIERS[idx];
    const next = idx < NITRO_TIERS.length - 1 ? NITRO_TIERS[idx + 1] : null;
    const minMo = tier.minMonths;
    const maxMo = next ? next.minMonths - 1 : minMo + 12;
    const sharedMonths = Number(
      (minMo + 1 + Math.random() * Math.max(0.5, maxMo - minMo - 1.2)).toFixed(2)
    );
    const whole = Math.floor(sharedMonths);
    const extraDays = Math.round((sharedMonths - whole) * DAYS_PER_MONTH);
    const sharedSince = new Date(addMonths(now, -whole).getTime() - extraDays * MS_PER_DAY);
    const earliestMs = Date.UTC(2017, 0, 1);
    const latestAllowedMs = addMonths(sharedSince, -3).getTime();
    const createdMs = latestAllowedMs <= earliestMs ? earliestMs : Math.floor(earliestMs + Math.random() * (latestAllowedMs - earliestMs));
    const hex = BADGE_THEME_HEX[ACTIVE_NITRO_TIER] ?? "#5FD1F9";
    const colorInt = parseInt(hex.replace("#", ""), 16);
    const currentMonths = Math.round(sharedMonths);
    const remainingMonths = next ? Math.max(1, next.minMonths - currentMonths) : 0;
    return {
      tier: tier.key,
      sharedMonths,
      sharedSince,
      createdDate: new Date(createdMs),
      hex,
      colorInt,
      progressText: next ? `${remainingMonths} more month${remainingMonths === 1 ? "" : "s"}` : "Max tier reached"
    };
  }
  function tryGetRevengeApis() {
    const g = globalThis;
    const revenge = g.revenge ?? g.Revenge ?? g.vendetta;
    return {
      after: revenge?.patcher?.after,
      stores: {
        UserStore: revenge?.metro?.findStore?.("UserStore") ?? {},
        UserProfileStore: revenge?.metro?.findStore?.("UserProfileStore") ?? {}
      }
    };
  }
  var unpatches = [];
  var onLoad = () => {
    const state = buildState();
    unpatches = [];
    const { after, stores } = tryGetRevengeApis();
    const userStore = stores?.UserStore;
    if (after && userStore && typeof userStore.getCurrentUser === "function") {
      unpatches.push(
        after(userStore, "getCurrentUser", (_args, res) => {
          if (!res || typeof res !== "object") return res;
          return {
            ...res,
            premiumType: 2,
            accentColor: state.colorInt,
            bannerColor: state.hex,
            createdAt: state.createdDate
          };
        })
      );
    }
    const profileStore = stores?.UserProfileStore;
    if (after && profileStore && typeof profileStore.getUserProfile === "function") {
      unpatches.push(
        after(profileStore, "getUserProfile", (_args, res) => {
          if (!res || typeof res !== "object") return res;
          return {
            ...res,
            premiumType: 2,
            premiumSince: state.sharedSince,
            premiumGuildSince: INCLUDE_BOOST_MAX ? state.sharedSince : null,
            accentColor: state.colorInt,
            themeColors: [state.colorInt, state.colorInt]
          };
        })
      );
    }
  };
  var onUnload = () => {
    for (const stop of unpatches) {
      try {
        stop();
      } catch {
      }
    }
    unpatches = [];
  };
  var index_default = { onLoad, onUnload };
  return __toCommonJS(index_exports);
})();
return __profileTierPreview;
}
