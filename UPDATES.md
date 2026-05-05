# Spice — release / update workflow

Spice's auto-updater (Option B) polls a single JSON manifest hosted on
**evzero.org**. Each time you cut a new release you upload two files to
your web host:

1. The new build ZIP — e.g. `Spice-v0.1.4-alpha-win-x64.zip`
2. An updated `latest.json` pointing to it

That's it. No GitHub Actions, no signing, no installer wizard.

---

## File 1 — `latest.json`

Host at: **`https://evzero.org/spice/latest.json`**

```json
{
  "version": "0.1.4",
  "channel": "alpha",
  "url": "https://evzero.org/spice/Spice-v0.1.4-alpha-win-x64.zip",
  "notes": "Crosshair upload now accepts WEBP.\nFixed drag handle vanishing on small images.\nNew Chevron preset.",
  "mandatory": false
}
```

| Field | Required | Purpose |
|---|---|---|
| `version` | yes | Numeric semver only — strip `-alpha`/`-beta`. The app compares this against its own `package.json` version. |
| `channel` | no | `alpha` / `beta` / `stable`. Cosmetic — shown next to the version in the UI. |
| `url` | yes | Direct download URL for the ZIP. Opened in the user's default browser when they click DOWNLOAD. |
| `notes` | no | Plain text release notes. `\n` becomes a line break in the UI. Keep short — a few lines, not an essay. |
| `mandatory` | no | Reserved for future "must update" flag. Currently ignored. |

The endpoint must respond with `application/json` and CORS doesn't matter
(Spice fetches from the main process, not the renderer).

---

## File 2 — the build ZIP

Build with:

```bash
cd Z:\spice
npm run build
npx electron-packager . Spice --platform=win32 --arch=x64 --out=release \
  --overwrite --prune=true --icon=electron/spice.ico \
  --asar.unpack="**/*.node" \
  --app-version=0.1.4 --build-version=0.1.4 \
  --win32metadata.CompanyName="EvZero" \
  --win32metadata.FileDescription="Spice — desktop overlay" \
  --win32metadata.ProductName="Spice"
mv release/Spice-win32-x64 release/Spice-v0.1.4-alpha-win-x64
powershell Compress-Archive -Path release/Spice-v0.1.4-alpha-win-x64 \
  -DestinationPath release/Spice-v0.1.4-alpha-win-x64.zip -CompressionLevel Optimal
```

Then upload both `Spice-v0.1.4-alpha-win-x64.zip` and the updated
`latest.json` to the same `evzero.org/spice/` directory.

---

## Release checklist

1. Bump version in **`package.json`** (`"version": "0.1.4"`)
2. Bump version strings in **`src/app/App.tsx`** — search for `0.1.3`
3. Update `BUILD vX.Y.Z-ALPHA` line in **`release/.../README.txt`** template
4. `npm run build` + `electron-packager` (commands above)
5. Smoke-test the new `Spice.exe` (login, GO LIVE, swap monitor)
6. Compress to ZIP
7. Upload ZIP to `evzero.org/spice/`
8. Edit `latest.json` with new version + URL + notes
9. Upload `latest.json` (overwrite the old one)
10. Existing testers see "UPDATE AVAILABLE" within ~1.5 s of next launch.

---

## How testers experience it

- App auto-checks on launch (silent — only shows banner if a newer version exists)
- Settings → ABOUT → UPDATES section has a manual `CHECK NOW ↻` button
- When a newer build is found, an accent-bordered card appears with:
  - Current → new version arrow
  - Release notes
  - `DOWNLOAD ↗` button → opens `url` in the user's default browser
- After downloading, the user extracts and replaces the folder. Settings
  and profiles persist (stored in `%APPDATA%\spice\`, separate from the
  app folder).

---

## When you outgrow this approach

When releases happen more than ~once a month and testers complain about
manual extraction, migrate to **`electron-updater` + GitHub Releases**.
That gives true in-app patching (no manual download / extract). Requires:

- NSIS installer (needs Windows Developer Mode toggled on the build machine, or admin)
- Releases pushed to GitHub Releases with `latest.yml` + `*.exe.blockmap` files
- ~50 lines in `main.cjs` to wire `autoUpdater.checkForUpdatesAndNotify()`

Holding off until v0.2 is reasonable.
