# SimpleEdgeProxyConfiguration
This is a very simple proxy configuration extension for Microsoft Edge.

## Installation
It's not in Microsoft Edge Add-ons website, it's even not packed.

You can pull or download source code, then turn on Developer Mode in Microsoft Edge Extensions tab and load it from source code -- click the "Load unpacked" button then choose the "src" folder.

## Screenshot
<img src="https://github.com/RickyLin/SimpleEdgeProxyConfiguration/blob/main/documents/images/UI.png" width="320" />

## Usage

The extension page has four sections, from top to bottom: profile selection, profile details (add/edit/delete), bypass list, and the current proxy configuration.

### Turn On Proxy
1. In the **Profile** dropdown, select **No Proxy** (or just start filling in the Profile Details section).
2. In **Profile Details**, enter a profile name, choose the proxy scheme (HTTP, HTTPS or SOCKS5), and enter the server and port.
3. Click **Save** -- the profile is saved and applied right away.

### Switch Profiles
Select a profile in the **Profile** dropdown and it is applied immediately. Its details are loaded into the Profile Details section for editing.

### Manage Profiles
- **Save** -- save the values in Profile Details as a profile; an existing profile with the same name is overwritten. The saved profile is applied immediately.
- **Rename** -- rename the selected profile to the name in the Profile Name field.
- **Delete** -- remove the selected profile. If it was the active profile, the browser proxy is reset to the system configuration.

### Bypass List
The bypass list is shared across all profiles. Changes are saved automatically and re-applied to the active profile.

### Turn Off Proxy
Select **No Proxy** in the **Profile** dropdown to reset the proxy configuration back to the default system configuration. The "Current Proxy Configuration" section will be updated as well.

## Extension Upgrade
The Microsoft Edge browser always runs the lastest code whenever opening up the extension window by clicking extension icon unless you change manifest.json file, in later case, you need to reload extension in Extensions tab.
