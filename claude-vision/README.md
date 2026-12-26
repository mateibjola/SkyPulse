# Claude Vision

Talk to Claude instead of Meta AI through Ray-Ban Meta glasses, with an Android phone. The glasses
hear you and take photos, the phone sends them to the Claude API, and the answer is spoken in your
ear.

**Not yet tried on real glasses or with the real Claude API.** It is tested against Meta's simulated
glasses and a stand-in for Claude.

## Set up

1. In the [Wearables Developer Center](https://wearables.developer.meta.com/), verify your developer
   account (as a business, or with ID) and add your Meta account as a designated test account. Meta
   has required both for Developer Mode since 9 December 2026.
2. There, add an app with the package name `app.claudevision.glasses`, turn on Camera and Speech,
   request approval for Voice Invocations, and set the spoken name to "Claude Vision". Until that is
   approved, "Hey Meta" may not start the app, but its button does.
3. In the Meta AI app: Settings > App Info, tap the version five times, turn on Developer Mode.
4. Install the app, by opening the APK on the phone or with `./gradlew :app:installRelease`.
5. Follow the steps on its screen. It asks for an API key from the
   [Claude Console](https://platform.claude.com/settings/keys), which needs credit. This is billed
   separately from a claude.ai subscription and doesn't share its memory or connectors.

If Meta insists on your app's own credentials, put `mwdat_application_id` and `mwdat_client_token`
in `local.properties` and build it yourself.

## Use

- Say "Hey Meta, start Claude Vision", or tap the button in the app. Then just talk. Ask "what's
  this?" and it looks.
- If it misses a follow-up question, start with "Claude". Right after it has spoken it ignores
  anything that sounds like its own words coming back.
- "Stop" interrupts. "Goodbye", or 90 seconds of silence, ends the conversation. Until then
  everything the glasses hear is sent to Claude, including other people.
- With **Always on**, it reconnects by itself and only answers when you start with "Claude". Start it
  again after restarting the phone.

"Hey Meta" can't be replaced: Meta doesn't let apps have their own wake word. Meta's speech and
voice launch features are experimental, so for now the app can't be published in a store.

## Privacy

What you say is turned into text by the glasses. The text and any photos go to Anthropic. The API
key is encrypted on the phone and only ever sent to Anthropic.

## Test

```
./gradlew :brain:test                    # The conversation, against a fake Claude
./gradlew :app:connectedDebugAndroidTest # The whole app, with Meta's simulated glasses
```
