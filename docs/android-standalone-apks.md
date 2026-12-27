# Side-by-side Android APKs

Each Playable Mbira / Mbira Bliss Android version installs as its **own app**. A newer APK does not replace an older one, and an older APK can be installed next to a newer one.

## Why versions used to collide

Every earlier APK used the same Android package id, `com.starmother.mbiraapp`, and the same launcher name. Android therefore treated v1, v5.4, and v5.6 as upgrades of one app. That produced the two field reports:

1. Installing a newer APK overwrote the version already on the phone.
2. Installing an older APK afterwards failed with **App not installed**, because Android blocks that downgrade.

## What a side-by-side APK changes

The **Build Android APK** workflow stamps each version with:

| Field | Example for `v5.6.0` |
| --- | --- |
| Package id (`applicationId`) | `com.starmother.mbiraapp.v5_6_0` |
| Launcher label | `Mbira Bliss v5.6.0` (older refs keep **Playable Mbira**, e.g. `Playable Mbira v5.4.0`) |
| `versionName` / `versionCode` | `5.6.0` / `5006000` |
| FileProvider authority | `com.starmother.mbiraapp.v5_6_0.fileprovider` |
| URL scheme | `com.starmother.mbiraapp.v5_6_0` |
| APK filename | `Mbira-app-v5.6.0.apk`, or `Mbira-app-v5.6.0-standalone.apk` when the original asset must stay published |

Dots in the version become underscores so every package-id segment still starts with a letter. Hyphens become `_h`, and underscores become `_u`, so tags such as `v0.1.0-dec19`, `v5.4.0`, and `preview-v6.5` cannot collapse onto the same id.

Because the package ids differ, Android keeps each version's icon, data, and install separately. Two versions can sit on the home screen at the same time, for example **Playable Mbira v1.0**, **Playable Mbira v5.4.0**, and **Mbira Bliss v5.6.0**.

## Download

- GitHub Releases: https://github.com/rudemeanguy-pixel/Mbira-app/releases
- Workflow artifacts: https://github.com/rudemeanguy-pixel/Mbira-app/actions/workflows/android-apk.yml

Prefer a `-standalone.apk` file when a release also still lists the older shared-id APK. APKs published before this packaging change keep the old shared package id; they will still overwrite each other until you install a standalone rebuild of that version.

On the phone, allow installs from the browser or Files app if Android asks, then open the APK.

## Cut a standalone APK

Run **Actions → Build Android APK** from `main` so the workflow can apply side-by-side packaging even when `git_ref` points at an older tag.

| Input | Use |
| --- | --- |
| `version_tag` | Unique release tag, such as `v5.4.0` or `v1.0` |
| `version_label` | Optional launcher label. Defaults to `version_tag`. |
| `git_ref` | Branch, tag, or commit SHA of the build to package |
| `release_notes` | Optional GitHub Release notes |
| `attach_release` | Leave enabled to publish or attach a GitHub Release asset. Disable it to keep only the workflow artifact. |
| `standalone_rebuild` | Force the `-standalone.apk` filename. The workflow also chooses that name automatically when `Mbira-app-<tag>.apk` is already published. |

The workflow never replaces an existing release asset. If `Mbira-app-v5.4.0.apk` is already on the `v5.4.0` release, the new side-by-side build is attached as `Mbira-app-v5.4.0-standalone.apk`.

### Older versions

| Version | `version_tag` | `git_ref` |
| --- | --- | --- |
| Dec 19 / v1 baseline | `v0.1.0-dec19` or `v1.0` | `v0.1.0-dec19` or `44d9a390cc7ead95e9234ca706c169e6023c7036` |
| v3 | `v3.0.0` | `v3.0.0` |
| v4 | `v4.0.0` | `v4.0.0` |
| v5 | `v5.0.0` | `v5.0.0` |
| v5.4 | `v5.4.0` | `v5.4.0` |
| v5.6 | `v5.6.0` | `v5.6.0` |

For a v1 launcher name that matches the old install dialog, set `version_tag` to `v1.0` and `git_ref` to the Dec 19 commit.

Pushing a new `v*` tag still publishes that commit, as long as the tagged commit contains this workflow.

## Local check

```bash
node scripts/androidStandaloneIdentity.mjs resolve --version-tag v5.4.0 --base-app-name "Playable Mbira"
node scripts/androidStandaloneIdentity.test.mjs
```
