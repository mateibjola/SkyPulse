# Claude Vision

Talk to Claude through Meta AI glasses (Ray-Ban Meta, Ray-Ban Display, Oakley Meta) with an Android
phone. The glasses hear you and take photos, the phone sends them to the Claude API, and the answer
is spoken in your ear. Meta AI only launches the app.

## Set up

1. In the Meta AI app: Settings > App Info, tap the version five times, turn on Developer Mode.
2. In the [Wearables Developer Center](https://wearables.developer.meta.com/): add an app with the
   package name `app.claudevision.glasses`, turn on Camera, Speech and Voice Invocations, and set
   the spoken name to "Claude Vision".
3. Build and install the app, then follow the steps on its screen:

   ```
   ./gradlew :app:installDebug
   ```

   It asks for an API key from the [Claude Console](https://platform.claude.com/settings/keys). The
   key is encrypted on the phone and only ever sent to Anthropic. API use is billed separately from
   a claude.ai subscription.

If your project in the Developer Center needs its own credentials, put `mwdat_application_id` and
`mwdat_client_token` in `local.properties`.

## Use

- Say "Hey Meta, start Claude Vision", then just talk. Ask "what's this?" and it looks.
- "Stop" interrupts. "Goodbye", or 90 seconds of silence, ends the conversation.
- With **Always on**, it stays connected and answers when you start with "Claude".

"Hey Meta" can't be replaced: Meta doesn't let apps have their own wake word. Meta's speech and
voice launch features are experimental, so for now the app can't be published in a store.

## Test

```
./gradlew :brain:test                    # The conversation, against a fake Claude
./gradlew :app:connectedDebugAndroidTest # The whole app, with Meta's simulated glasses
```
