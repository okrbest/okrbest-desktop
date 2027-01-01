# Administrator policies for O'talk Desktop

O'talk Desktop can be pre-configured and locked down by an administrator. These are the policy templates for it.

| Policy | What it does |
|---|---|
| `DefaultServerList` | Servers that are pre-configured for every user. Each entry is a name and a URL |
| `EnableServerManagement` | Whether users can add and remove servers themselves |
| `EnableAutoUpdater` | Whether users are notified of new versions. It only has an effect in a build of the app that checks for updates |
| `TrustedEmbeddedMediaOrigins` | Embedded origins that may reuse the media permissions granted to a server |

O'talk Desktop only reads its own policies. Policies set for the Mattermost desktop app do not apply to it.

## Windows (Group Policy)

The app reads the registry key `SOFTWARE\Policies\Otalk` under `HKEY_LOCAL_MACHINE` and `HKEY_CURRENT_USER`.

1. Copy `otalk.admx` to `C:\Windows\PolicyDefinitions` and `en-US\otalk.adml` to `C:\Windows\PolicyDefinitions\en-US`. In a domain, copy them to the central store instead.
2. Open the Group Policy editor (`gpedit.msc`) and go to **Administrative Templates** > **O'talk**, under **Computer Configuration** or **User Configuration**.
3. Select a policy, for example `DefaultServerList`, and choose **Edit policy setting**.
4. Choose **Enabled**, then **Show** under Options, and enter the servers. "Value name" is the name of the server and "Value" is its URL.

   | Value name | Value |
   |---|---|
   | Example | `https://chat.example.com` |

5. Start O'talk Desktop again. The server appears in the server list.

Windows Home has no Group Policy editor. The same values can be written to the registry key directly.

## macOS (MDM)

The app reads managed preferences of the domain `com.okrbest.otalk.Desktop`. An example property list and instructions are in the `mdm` folder inside the app bundle (`Contents/Resources/mdm`).
