# Follow User for Discord Phoenix

Follow a friend between voice channels. When they switch channels, you switch with them.

This is a plugin for [Sunbird](https://github.com/sunbird-tools/sunbird), the mod for Discord Phoenix (Discord's new desktop app).

## Install

You need Discord Phoenix on desktop with Sunbird 2026.12.21 or newer.

1. Download `follow-user.js` from the [latest release](../../releases/latest).
2. Open Discord's settings and go to Sunbird's **Plugins** page.
3. Choose to install from a file and pick `follow-user.js`.
4. Make sure the plugin is turned on, then restart Discord so it can see who is already in voice.

## How to use

Right-click someone and choose **Follow User**.

- **If you're in a voice channel,** you join theirs and move along whenever they switch.
- **If you're not in voice,** their channel opens and you join it yourself. When they join or switch channels later, you get a notification that opens the channel.

While you're following someone, a green button <img src="assets/icon.svg" width="20" alt="Follow icon"> appears next to Mute. Press it to join them or stop following. You can also right-click them again and choose **Unfollow User**.

If you leave voice yourself, the plugin won't pull you back in. It continues when you join a channel again. Following ends when you restart Discord.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Join right away | On | Join their channel as soon as you follow them |
| Only manual | Off | Only join when you press the button next to Mute |
| Leave with them | Off | Leave voice when they leave the channel you share |
| Move back | Off | Go back to them when someone else moves you |
| Wait for a free slot | On | Try a full channel again when someone leaves it |
| Notify when you're not in voice | On | Show a notification that opens their channel |
| Other servers (experimental) | Off | Also follow them into a different server |

## Troubleshooting

**Nothing happens when they switch.** You may not have permission to join that channel, or it may be full. It also won't follow into another server unless you turn that setting on.

**It says they aren't in a voice channel, but they are.** Restart Discord so the plugin can see who is already in voice. It can only see channels that you can see.

**I hear the mute sound when I move.** That's normal. The plugin quickly toggles your mute so Discord sends the channel change. If you're muted, it toggles deafen instead.

**Their channel opens in the wrong app.** If you also have the regular Discord app, it may be the one that opens `discord://` links.

**Something else is wrong.** Open an issue and include your Sunbird version.

## Good to know

- If you're deafened but not muted, your microphone may open for a moment when you move. Mute yourself first to avoid this.
- It can't connect you to voice when you're not in a channel yet. Sunbird has no way for plugins to do that.
- It can't follow people into DM calls.
- The plugin asks for three permissions: `gateway` to see who is in which channel, `gateway-send` to switch your channel, and `discord-write` to toggle your mute and leave voice. It doesn't connect to any other servers.
- Only follow people who are okay with it.
- Mods are against Discord's Terms of Service, so use this at your own risk.
- This project isn't affiliated with Discord or Sunbird.

## Credits and license

Based on [VoiceChannelFollowUser](https://github.com/bluscream-vencord-plugins/voiceChannelFollowUser) by D3SOX and Bluscream, Copyright (c) 2026 Vendicated and contributors. Rewritten for Sunbird in December 2026.

Licensed under [GPL-3.0-or-later](LICENSE), like the original.
