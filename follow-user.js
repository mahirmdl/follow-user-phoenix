// @description Follow someone between voice channels
// @version 1.0.0
// @permissions gateway gateway-send discord-write
// @platform desktop
// @min-sunbird 2026.12.21
// SPDX-License-Identifier: GPL-3.0-or-later
// Based on VoiceChannelFollowUser, Copyright (c) 2026 Vendicated and contributors

(() => {
  const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#000"><path d="M8 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8Z"/><path d="M1 20c0-4 3-6 7-6c4 0 7 2 7 6Z"/><path d="M17 7l5 5-5 5v-3.5h-3v-3h3Z"/></svg>';

  const calls = new Map();
  const names = new Map();
  const sessions = new Map();

  let following = null;
  let mine = null;
  let onOtherDevice = false;
  let target = null;
  let frames = 0;
  let muted = false;
  let lastJoinId = 0;
  let lastMoveBack = 0;
  let failed = {};
  let button = null;
  let closeNotice = null;

  const settings = phoenix.settings.define({
    joinOnFollow: {
      type: "switch",
      title: "Join right away",
      description: "Join their channel as soon as you follow them",
      default: true,
    },
    onlyManual: {
      type: "switch",
      title: "Only manual",
      description: "Only join when you press the button next to Mute",
      default: false,
    },
    followLeave: {
      type: "switch",
      title: "Leave with them",
      description: "Leave voice when they leave the channel you share",
      default: false,
    },
    moveBack: {
      type: "switch",
      title: "Move back",
      description: "Go back to them when someone else moves you",
      default: false,
    },
    waitForSlot: {
      type: "switch",
      title: "Wait for a free slot",
      description: "Try a full channel again when someone leaves it",
      default: true,
    },
    whenIdle: {
      type: "select",
      title: "When you're not in voice",
      description: "What to do when they join or switch channels",
      options: [
        { value: "notify", label: "Show a notification" },
        { value: "join", label: "Join automatically" },
        { value: "nothing", label: "Do nothing" },
      ],
      default: "notify",
    },
    otherServers: {
      type: "switch",
      title: "Other servers (experimental)",
      description: "Also follow them into a different server",
      default: false,
    },
  });

  const me = () => phoenix.here().userId;
  const nameOf = (user) => names.get(user) ?? "this user";
  const canAutoJoin = () => following && mine && !settings.onlyManual;

  function track(user, call) {
    const before = calls.get(user);
    if (call) calls.set(user, call);
    else calls.delete(user);
    if (!following || before?.channel === call?.channel) return;

    if (user === following) {
      failed = {};
      clearNotice();
      if (call && !mine && settings.whenIdle === "notify") showNotice(call);
      else if (call) schedule();
      else if (settings.followLeave && canAutoJoin() && before.channel === mine.channel) leave();
    } else if (before && settings.waitForSlot && before.channel === calls.get(following)?.channel) {
      if (failed.channel === before.channel && failed.times < 3) schedule();
    }
  }

  function readState(state, guild) {
    const user = state.user_id;
    const name = state.member?.user?.global_name || state.member?.user?.username;
    if (name) names.set(user, name);
    const call = state.channel_id ? { channel: state.channel_id, guild: state.guild_id ?? guild ?? null } : null;
    if (user === me()) ownState(state.session_id, call);
    else track(user, call);
  }

  function readGuild(guild) {
    for (const [user, call] of calls) if (call.guild === guild.id) calls.delete(user);
    for (const state of guild.voice_states ?? []) readState(state, guild.id);
  }

  function ownState(session, call) {
    if (!sessions.has(me()) && mine && call?.channel === mine.channel) sessions.set(me(), session);
    if (sessions.get(me()) !== session) {
      onOtherDevice = !!call;
      if (call) mine = null;
      return;
    }
    onOtherDevice = false;
    const before = mine;
    mine = call;
    if (!before || !call || before.channel === call.channel || target) return;
    if (settings.moveBack && Date.now() - lastMoveBack > 5000) {
      lastMoveBack = Date.now();
      schedule();
    }
  }

  async function schedule() {
    const id = ++lastJoinId;
    await phoenix.sleep(750);
    if (id !== lastJoinId || !following || settings.onlyManual) return;
    if (mine) return join(false);
    const call = calls.get(following);
    if (settings.whenIdle === "join" && !onOtherDevice && call?.guild) openChannel(call);
  }

  function openChannel(call) {
    phoenix.ui.openUrl(`discord://-/channels/${call.guild}/${call.channel}`);
  }

  function clearNotice() {
    closeNotice?.();
    closeNotice = null;
  }

  function showNotice(call) {
    if (settings.onlyManual || !call.guild) return;
    closeNotice = phoenix.ui.notify({
      title: `${nameOf(following)} is in a voice channel`,
      body: "Open it to join them",
      durationMs: 15000,
      onPress: () => openChannel(call),
    });
  }

  function leave() {
    phoenix.discord.voice("leave").catch((err) => phoenix.log.error(err));
  }

  async function flip(action) {
    const before = frames;
    await phoenix.discord.voice(action);
    for (let i = 0; i < 20 && frames === before; i++) await phoenix.sleep(50);
  }

  async function join(manual) {
    const say = (text) => manual && phoenix.ui.toast(text);
    const call = calls.get(following);
    if (target) return;
    if (!call) return say(`${nameOf(following)} isn't in a voice channel you can see`);
    if (!call.guild) return say("Can't follow into DM calls");
    if (!mine) return manual && openChannel(call);
    if (call.channel === mine.channel) return say("You're already in the same channel");
    if (call.guild !== mine.guild && !settings.otherServers) return say(`${nameOf(following)} is in another server`);

    target = { ...call, from: mine.channel };
    const { channel } = call;
    const action = muted ? "toggleDeafen" : "toggleMute";
    try {
      await flip(action);
      await flip(action);
      for (let i = 0; i < 40 && target && mine && mine.channel !== channel; i++) await phoenix.sleep(50);
    } catch (err) {
      phoenix.log.error(err);
      phoenix.ui.toast("Following failed, check your mute state");
    }
    const cancelled = !target;
    target = null;
    if (cancelled || !mine) return;

    if (mine.channel !== channel) {
      failed = { channel, times: failed.channel === channel ? failed.times + 1 : 1 };
      say("Couldn't join, the channel may be full or private");
    }
    const now = calls.get(following);
    if (now && now.channel !== channel) schedule();
  }

  function follow(user) {
    following = user;
    failed = {};
    clearNotice();
    showButton();
    phoenix.ui.toast(`Following ${nameOf(user)}`);
    if (settings.joinOnFollow && calls.has(user)) join(true);
  }

  function unfollow() {
    following = null;
    lastJoinId++;
    clearNotice();
    showButton();
  }

  function showButton() {
    button?.();
    button = following && phoenix.ui.addAccountButton({
      icon: ICON,
      label: `Following ${nameOf(following)}`,
      tint: 0xff23a55a,
      onPress: openMenu,
    });
  }

  async function openMenu() {
    const picked = await phoenix.ui.choose({
      title: "Follow User",
      message: `You're following ${nameOf(following)}.`,
      options: ["Join them", { label: "Stop following", danger: true }, "Cancel"],
    });
    if (picked === 0) join(true);
    if (picked === 1) unfollow();
  }

  phoenix.gateway.onSend(4, (state) => {
    frames++;
    if (!state.channel_id) {
      mine = target = null;
      return;
    }
    muted = state.self_mute || state.self_deaf;
    if (target && state.channel_id === target.from) {
      state.channel_id = target.channel;
      state.guild_id = target.guild;
      return;
    }
    if (target && state.channel_id !== target.channel) target = null;
    mine = { channel: state.channel_id, guild: state.guild_id ?? null };
  });

  const listen = (name, handler) => {
    const event = phoenix.gateway[name];
    if (event) phoenix.on(event, handler);
    else phoenix.log.warn(`${name} is missing in this build`);
  };

  listen("ready", (data) => sessions.set(data.user.id, data.session_id));
  listen("readySupplemental", (data) => data.guilds?.forEach(readGuild));
  listen("guildCreate", readGuild);
  listen("voiceStateUpdate", (state) => readState(state));
  listen("voiceStateUpdateBatch", (data) => {
    for (const state of data.voice_states ?? []) readState(state, data.guild_id);
  });
  listen("passiveUpdateV2", (data) => {
    for (const state of data.updated_voice_states ?? []) readState(state, data.guild_id);
    for (const user of data.removed_voice_states ?? []) {
      if (user !== me() && calls.get(user)?.guild === data.guild_id) track(user, null);
    }
  });
  listen("guildDelete", (data) => {
    if (data.unavailable) return;
    for (const [user, call] of [...calls]) if (call.guild === data.id) track(user, null);
  });

  phoenix.onAccountSwitch?.(() => {
    unfollow();
    mine = null;
  });

  phoenix.ui.addMenuAction({
    target: "user",
    label: "Follow User",
    visible: (ctx) => ctx.id !== following && ctx.id !== me(),
    onPress: (ctx) => follow(ctx.id),
  });
  phoenix.ui.addMenuAction({
    target: "user",
    label: "Unfollow User",
    visible: (ctx) => ctx.id === following,
    onPress: unfollow,
  });
})();
