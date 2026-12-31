# Managed preferences for O'talk on macOS

This folder contains an example property list for managing the O'talk desktop app with MDM. The app reads the same settings as the Windows Group Policy template: `DefaultServerList`, `EnableServerManagement`, `EnableAutoUpdater` and `TrustedEmbeddedMediaOrigins`.

The app reads managed preferences of its own bundle ID, `com.okrbest.otalk.desktop`. Preferences set for the Mattermost desktop app use another bundle ID and do not apply to O'talk.

## Deploy with MDM

Create a custom settings payload for the preference domain `com.okrbest.otalk.desktop` with the keys of `example-managed-preferences.plist`.

## Try it on one Mac

1. Copy the plist into Managed Preferences using the app's bundle ID as the filename:

   ```bash
   sudo cp example-managed-preferences.plist "/Library/Managed Preferences/com.okrbest.otalk.desktop.plist"
   ```

2. Ensure the file is readable by the user running the app:

   ```bash
   sudo chmod 644 "/Library/Managed Preferences/com.okrbest.otalk.desktop.plist"
   ```

3. Launch (or relaunch) the O'talk desktop app.

To remove it:

```bash
sudo rm "/Library/Managed Preferences/com.okrbest.otalk.desktop.plist"
```

## Customizing the example

Edit `example-managed-preferences.plist` before copying:

- **DefaultServerList**: Array of dicts with `name` (string) and `url` (string). Add more `<dict>...</dict>` entries for extra servers.
- **EnableServerManagement**: `true` or `false`.
- **EnableAutoUpdater**: `true` or `false`. It only has an effect in a build of the app that checks for updates.
- **TrustedEmbeddedMediaOrigins**: Array of dicts with `serverOrigin` (string) and `embeddedOrigin` (string). Add one entry for each embedded media origin that should be allowed to reuse media permissions granted to the matching server origin.
