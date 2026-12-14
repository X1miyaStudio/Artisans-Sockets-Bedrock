import {
  world,
  system,
  EquipmentSlot,
  ItemStack,
  CommandPermissionLevel,
  CustomCommandStatus
} from "@minecraft/server";
import { ModalFormData, FormCancelationReason } from "@minecraft/server-ui";

const PROP_LANG = "x1_as_lang";
const PROP_FX = "x1_as_fx";

const ANVIL_IDS = new Set([
  "minecraft:anvil",
  "minecraft:chipped_anvil",
  "minecraft:damaged_anvil"
]);

const GEMS = {
  "minecraft:quartz": {
    key: "quartz",
    enTool: "§6✦ Socket: Quartz (Auto-Smelt)",
    ruTool: "§6✦ Самоцвет: Кварц (Авто-плавка)",
    enArmor: "§6✦ Socket: Quartz (Ironhide)",
    ruArmor: "§6✦ Самоцвет: Кварц (Стойкость)",
    particle: "minecraft:basic_flame_particle"
  },
  "minecraft:amethyst_shard": {
    key: "amethyst",
    enTool: "§d✦ Socket: Amethyst (Swiftness)",
    ruTool: "§d✦ Самоцвет: Аметист (Ускорение)",
    enArmor: "§d✦ Socket: Amethyst (Swiftness)",
    ruArmor: "§d✦ Самоцвет: Аметист (Ускорение)",
    particle: "minecraft:sparkler_emitter"
  },
  "minecraft:diamond": {
    key: "diamond",
    enTool: "§b✦ Socket: Diamond (Power & Haste)",
    ruTool: "§b✦ Самоцвет: Алмаз (Сила и Спешка)",
    enArmor: "§b✦ Socket: Diamond (Vitality)",
    ruArmor: "§b✦ Самоцвет: Алмаз (Живучесть)",
    particle: "minecraft:critical_hit_emitter"
  },
  "minecraft:emerald": {
    key: "emerald",
    enTool: "§a✦ Socket: Emerald (Masterwork)",
    ruTool: "§a✦ Самоцвет: Изумруд (Мастерство)",
    enArmor: "§a✦ Socket: Emerald (Feather Leap)",
    ruArmor: "§a✦ Самоцвет: Изумруд (Лёгкий шаг)",
    particle: "minecraft:villager_happy"
  },
  "minecraft:lapis_lazuli": {
    key: "lapis",
    enTool: "§9✦ Socket: Lapis (Aqua & XP)",
    ruTool: "§9✦ Самоцвет: Лазурит (Опыт и Подводье)",
    enArmor: "§9✦ Socket: Lapis (Deep Diver)",
    ruArmor: "§9✦ Самоцвет: Лазурит (Глубоководье)",
    particle: "minecraft:water_splash_particle"
  }
};

const AUTO_SMELT_MAP = {
  "minecraft:raw_iron": "minecraft:iron_ingot",
  "minecraft:raw_gold": "minecraft:gold_ingot",
  "minecraft:raw_copper": "minecraft:copper_ingot",
  "minecraft:cobblestone": "minecraft:stone",
  "minecraft:cobbled_deepslate": "minecraft:deepslate",
  "minecraft:sand": "minecraft:glass",
  "minecraft:red_sand": "minecraft:glass",
  "minecraft:clay_ball": "minecraft:brick",
  "minecraft:netherrack": "minecraft:netherbrick",
  "minecraft:ancient_debris": "minecraft:netherite_scrap",
  "minecraft:oak_log": "minecraft:charcoal",
  "minecraft:spruce_log": "minecraft:charcoal",
  "minecraft:birch_log": "minecraft:charcoal",
  "minecraft:jungle_log": "minecraft:charcoal",
  "minecraft:acacia_log": "minecraft:charcoal",
  "minecraft:dark_oak_log": "minecraft:charcoal",
  "minecraft:mangrove_log": "minecraft:charcoal",
  "minecraft:cherry_log": "minecraft:charcoal",
  "minecraft:pale_oak_log": "minecraft:charcoal"
};

const TOOL_SUFFIXES = ["_sword", "_pickaxe", "_axe", "_shovel", "_hoe"];
const SPECIAL_TOOLS = new Set(["minecraft:bow", "minecraft:crossbow", "minecraft:trident", "minecraft:mace", "minecraft:shears"]);
const ARMOR_SUFFIXES = ["_helmet", "_chestplate", "_leggings", "_boots"];

const MSG = {
  en: {
    socketed: (gemLabel) => `§d[Artisan's Sockets] §aForged ${gemLabel}§a!`,
    already: "§e[Artisan's Sockets] This item already has a gemstone socket.",
    uiTitle: "Artisan's Sockets Settings",
    uiLang: "Language",
    uiFx: "Forge Particles & Sounds",
    uiGuide: "Show Gemstone Guide in Chat",
    saved: "§d[Artisan's Sockets] §aSettings saved!",
    guide: [
      "§d§l=== Artisan's Sockets — Anvil Forging ===",
      "§7Drop a tool, weapon, or armor piece + 1 gemstone on top of an Anvil:",
      "§6• Quartz: §fAuto-smelt ores/blocks (tools) | Resistance I (armor)",
      "§d• Amethyst: §fSpeed I/II (tools & armor)",
      "§b• Diamond: §fHaste I + Strength I (tools) | Health Boost + Resistance (armor)",
      "§a• Emerald: §fHaste II (tools) | Jump Boost + Safe-Fall Slow Falling (armor)",
      "§9• Lapis: §fAqua Haste + bonus XP orbs (tools) | Conduit Power underwater (armor)"
    ].join("\n"),
    playerOnly: "This command can only be run by a player."
  },
  ru: {
    socketed: (gemLabel) => `§d[Artisan's Sockets] §aИнкрустирован ${gemLabel}§a!`,
    already: "§e[Artisan's Sockets] В этот предмет уже вставлен самоцвет.",
    uiTitle: "Настройки Artisan's Sockets",
    uiLang: "Язык",
    uiFx: "Частицы и звуки ковки",
    uiGuide: "Показать справку по самоцветам в чат",
    saved: "§d[Artisan's Sockets] §aНастройки сохранены!",
    guide: [
      "§d§l=== Artisan's Sockets — Ковка на наковальне ===",
      "§7Брось на наковальню инструмент, оружие или броню + 1 самоцвет:",
      "§6• Кварц: §fАвто-плавка руд/блоков (инстр.) | Сопротивление I (броня)",
      "§d• Аметист: §fСкорость I/II (инструменты и броня)",
      "§b• Алмаз: §fСпешка I + Сила I (инстр.) | Прилив здоровья + Сопротивление (броня)",
      "§a• Изумруд: §fСпешка II (инстр.) | Прыгучесть + Плавное падение (броня)",
      "§9• Лазурит: §fПодводная спешка + бонус XP (инстр.) | Сила источника в воде (броня)"
    ].join("\n"),
    playerOnly: "Эту команду может выполнять только игрок."
  }
};

function getLang() {
  return world.getDynamicProperty(PROP_LANG) === "ru" ? "ru" : "en";
}

function fxEnabled() {
  const v = world.getDynamicProperty(PROP_FX);
  return v === undefined ? true : Boolean(v);
}

function classifyGear(typeId) {
  if (SPECIAL_TOOLS.has(typeId)) return "tool";
  for (const s of TOOL_SUFFIXES) if (typeId.endsWith(s)) return "tool";
  for (const s of ARMOR_SUFFIXES) if (typeId.endsWith(s)) return "armor";
  return null;
}

function getSocketKey(item) {
  if (!item) return null;
  const lore = item.getLore();
  if (!lore || lore.length === 0) return null;
  for (const line of lore) {
    if (line.includes("Socket: Quartz") || line.includes("Самоцвет: Кварц")) return "quartz";
    if (line.includes("Socket: Amethyst") || line.includes("Самоцвет: Аметист")) return "amethyst";
    if (line.includes("Socket: Diamond") || line.includes("Самоцвет: Алмаз")) return "diamond";
    if (line.includes("Socket: Emerald") || line.includes("Самоцвет: Изумруд")) return "emerald";
    if (line.includes("Socket: Lapis") || line.includes("Самоцвет: Лазурит")) return "lapis";
  }
  return null;
}

function isOnAnvil(dim, loc) {
  const bx = Math.floor(loc.x);
  const by = Math.floor(loc.y);
  const bz = Math.floor(loc.z);
  for (let dy = 0; dy >= -1; dy--) {
    try {
      const blk = dim.getBlock({ x: bx, y: by + dy, z: bz });
      if (blk && ANVIL_IDS.has(blk.typeId)) return true;
    } catch {}
  }
  return false;
}

// 1. Anvil Socketing Scanner (every 10 ticks, only scans near players for zero lag)
system.runInterval(() => {
  const lang = getLang();
  const t = MSG[lang];
  const checkedDims = new Set();

  for (const player of world.getAllPlayers()) {
    const dim = player.dimension;
    const key = `${dim.id}:${Math.floor(player.location.x / 12)}:${Math.floor(player.location.z / 12)}`;
    if (checkedDims.has(key)) continue;
    checkedDims.add(key);

    let items;
    try {
      items = dim.getEntities({ type: "minecraft:item", location: player.location, maxDistance: 10 });
    } catch {
      continue;
    }
    if (items.length < 2) continue;

    const gearEnts = [];
    const gemEnts = [];
    for (const ent of items) {
      const comp = ent.getComponent("minecraft:item");
      if (!comp || !comp.itemStack) continue;
      const st = comp.itemStack;
      if (GEMS[st.typeId]) {
        gemEnts.push({ ent, stack: st, gem: GEMS[st.typeId] });
      } else {
        const kind = classifyGear(st.typeId);
        if (kind) gearEnts.push({ ent, stack: st, kind });
      }
    }
    if (gearEnts.length === 0 || gemEnts.length === 0) continue;

    for (const g of gearEnts) {
      if (!g.ent.isValid) continue;
      if (getSocketKey(g.stack) !== null) continue;
      if (!isOnAnvil(dim, g.ent.location)) continue;

      const match = gemEnts.find((m) => {
        if (!m.ent.isValid) return false;
        const dx = m.ent.location.x - g.ent.location.x;
        const dy = m.ent.location.y - g.ent.location.y;
        const dz = m.ent.location.z - g.ent.location.z;
        return dx * dx + dy * dy + dz * dz <= 2.25;
      });
      if (!match) continue;

      const label = g.kind === "tool"
        ? (lang === "ru" ? match.gem.ruTool : match.gem.enTool)
        : (lang === "ru" ? match.gem.ruArmor : match.gem.enArmor);

      const forged = g.stack.clone();
      const existingLore = forged.getLore() || [];
      forged.setLore([...existingLore, label]);

      const pos = { x: g.ent.location.x, y: g.ent.location.y + 0.15, z: g.ent.location.z };
      const remGem = match.stack.amount - 1;
      const gemType = match.stack.typeId;

      g.ent.remove();
      match.ent.remove();

      dim.spawnItem(forged, pos);
      if (remGem > 0) {
        dim.spawnItem(new ItemStack(gemType, remGem), pos);
      }

      if (fxEnabled()) {
        try {
          dim.spawnParticle(match.gem.particle, { x: pos.x, y: pos.y + 0.3, z: pos.z });
          player.playSound("random.anvil_use", { volume: 0.7, pitch: 1.25 });
        } catch {}
      }
      player.onScreenDisplay.setActionBar(t.socketed(label));
      break;
    }
  }
}, 10);

// 2. Quartz Auto-Smelt & Lapis Bonus XP on block break
world.afterEvents.playerBreakBlock.subscribe((ev) => {
  const player = ev.player;
  const item = ev.itemStackAfterBreak || ev.itemStackBeforeBreak;
  const socket = getSocketKey(item);
  if (socket !== "quartz" && socket !== "lapis") return;

  const dim = ev.dimension;
  const loc = { x: ev.block.location.x + 0.5, y: ev.block.location.y + 0.5, z: ev.block.location.z + 0.5 };

  if (socket === "lapis") {
    if (Math.random() < 0.35) {
      try {
        dim.spawnEntity("minecraft:xp_orb", loc);
      } catch {}
    }
    return;
  }

  // Quartz Auto-Smelt: check dropped raw/smeltable items at the broken block 1 tick later
  system.runTimeout(() => {
    try {
      const drops = dim.getEntities({ type: "minecraft:item", location: loc, maxDistance: 1.8 });
      let smeltedAny = false;
      for (const d of drops) {
        if (!d.isValid) continue;
        const comp = d.getComponent("minecraft:item");
        if (!comp || !comp.itemStack) continue;
        const targetId = AUTO_SMELT_MAP[comp.itemStack.typeId];
        if (!targetId) continue;
        const cnt = comp.itemStack.amount;
        const p = d.location;
        d.remove();
        dim.spawnItem(new ItemStack(targetId, cnt), p);
        smeltedAny = true;
      }
      if (smeltedAny && fxEnabled()) {
        dim.spawnParticle("minecraft:basic_flame_particle", loc);
        player.playSound("random.fizz", { volume: 0.25, pitch: 1.9 });
      }
    } catch {}
  }, 1);
});

// 3. Continuous Passive Socket Bonuses (every 20 ticks = 1 second)
const ARMOR_SLOTS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const eq = player.getComponent("minecraft:equippable");
    if (!eq) continue;

    const main = eq.getEquipment(EquipmentSlot.Mainhand);
    const toolSock = getSocketKey(main);

    const armorCounts = { quartz: 0, amethyst: 0, diamond: 0, emerald: 0, lapis: 0 };
    for (const sl of ARMOR_SLOTS) {
      const k = getSocketKey(eq.getEquipment(sl));
      if (k) armorCounts[k]++;
    }

    const dur = 50;
    const opts = { showParticles: false };

    // Tool bonuses (held)
    if (toolSock === "amethyst") {
      player.addEffect("speed", dur, { ...opts, amplifier: 0 });
    } else if (toolSock === "diamond") {
      player.addEffect("haste", dur, { ...opts, amplifier: 0 });
      player.addEffect("strength", dur, { ...opts, amplifier: 0 });
    } else if (toolSock === "emerald") {
      player.addEffect("haste", dur, { ...opts, amplifier: 1 });
    } else if (toolSock === "lapis") {
      player.addEffect("haste", dur, { ...opts, amplifier: player.isInWater ? 1 : 0 });
    }

    // Armor bonuses (worn)
    if (armorCounts.quartz > 0) {
      player.addEffect("resistance", dur, { ...opts, amplifier: armorCounts.quartz >= 3 ? 1 : 0 });
    }
    if (armorCounts.amethyst > 0) {
      player.addEffect("speed", dur, { ...opts, amplifier: armorCounts.amethyst >= 2 ? 1 : 0 });
    }
    if (armorCounts.diamond > 0) {
      player.addEffect("health_boost", 80, { ...opts, amplifier: armorCounts.diamond >= 2 ? 1 : 0 });
      player.addEffect("resistance", dur, { ...opts, amplifier: 0 });
    }
    if (armorCounts.emerald > 0) {
      player.addEffect("jump_boost", dur, { ...opts, amplifier: 0 });
      if (player.isFalling && player.getVelocity().y < -0.55) {
        player.addEffect("slow_falling", 30, { ...opts, amplifier: 0 });
      }
    }
    if (armorCounts.lapis > 0 && player.isInWater) {
      player.addEffect("conduit_power", dur, { ...opts, amplifier: 0 });
    }
  }
}, 20);

// 4. Native Settings & Guide UI via /x1miya:sockets
function showSocketsMenu(player, retriesLeft = 20) {
  const lang = getLang();
  const t = MSG[lang];
  const form = new ModalFormData()
    .title(t.uiTitle)
    .dropdown(t.uiLang, ["English", "Русский"], { defaultValueIndex: lang === "ru" ? 1 : 0 })
    .toggle(t.uiFx, { defaultValue: fxEnabled() })
    .toggle(t.uiGuide, { defaultValue: true });

  form.show(player).then((res) => {
    if (res.canceled) {
      if (res.cancelationReason === FormCancelationReason.UserBusy && retriesLeft > 0) {
        system.runTimeout(() => showSocketsMenu(player, retriesLeft - 1), 5);
      }
      return;
    }
    if (!res.formValues) return;
    const [langIdx, fx, sendGuide] = res.formValues;
    const newLang = langIdx === 1 ? "ru" : "en";
    world.setDynamicProperty(PROP_LANG, newLang);
    world.setDynamicProperty(PROP_FX, Boolean(fx));
    player.sendMessage(MSG[newLang].saved);
    if (sendGuide) player.sendMessage(MSG[newLang].guide);
  }).catch(() => {});
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
  customCommandRegistry.registerCommand(
    {
      name: "x1miya:sockets",
      description: "Open Artisan's Sockets settings & gemstone forging guide",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false
    },
    (origin) => {
      const player = origin.sourceEntity;
      if (!player || player.typeId !== "minecraft:player") {
        return { status: CustomCommandStatus.Failure, message: MSG[getLang()].playerOnly };
      }
      system.runTimeout(() => showSocketsMenu(player), 4);
      return { status: CustomCommandStatus.Success };
    }
  );
});
