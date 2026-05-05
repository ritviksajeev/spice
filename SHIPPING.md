# Shipping Spice — GitHub + evzero.org

End-to-end checklist for going from `git init` to "people are downloading it".

---

## 1. Push the source to GitHub

The `release/Spice-*/` folder + `release/*.zip` are gitignored — the repo
ships source only, the binary lives in GitHub Releases.

```powershell
cd Z:\spice

# Stage everything
git add .
git commit -m "Spice v0.1.3-alpha — initial public release"

# Create the GitHub repo (requires gh CLI, brew/winget install gh)
gh auth login
gh repo create ritviksajeev/spice --public --source=. --remote=origin `
  --description "Hardware-level desktop overlay for gamers — by EvZero"

# Push
git branch -M main
git push -u origin main
```

If you don't have `gh` CLI:

```powershell
# Create the empty repo manually at github.com/new (name: spice, public)
git remote add origin https://github.com/ritviksajeev/spice.git
git branch -M main
git push -u origin main
```

---

## 2. Create the v0.1.3-alpha release

Upload `Spice-v0.1.3-alpha-win-x64.zip` as a release asset.

```powershell
gh release create v0.1.3-alpha `
  release/Spice-v0.1.3-alpha-win-x64.zip `
  --title "v0.1.3-alpha — initial public release" `
  --notes-file CHANGELOG.md `
  --prerelease
```

(Use `--prerelease` flag while in alpha so it doesn't show as the
"latest stable" on the repo card.)

If you'd rather use the web UI: github.com/ritviksajeev/spice/releases/new
→ tag `v0.1.3-alpha` → drag-drop the ZIP → paste the changelog body.

---

## 3. Host the update manifest on evzero.org

Upload **two** files to your web host at `https://evzero.org/spice/`:

| File | Content |
|---|---|
| `Spice-v0.1.3-alpha-win-x64.zip` | The binary (mirror of the GitHub Releases asset) |
| `latest.json` | The update manifest (template at `release/latest.json`) |

The `latest.json` already in `release/` is preset to v0.1.3 — copy it as-is.

If your host uses S3 / Cloudflare, set:
- Cache-Control: `no-cache, must-revalidate` on `latest.json`
- Cache-Control: `public, max-age=86400` on the ZIP

---

## 4. Embed a download button on evzero.org

Drop this into any page on the site. Matches the Spice / EvZero aesthetic
(deep black, lavender accent, JetBrains Mono).

```html
<!-- Spice download card -->
<a href="https://evzero.org/spice/Spice-v0.1.3-alpha-win-x64.zip"
   download
   style="
     display: inline-flex; align-items: center; gap: 14px;
     padding: 18px 24px;
     background: #0F0F0F;
     border: 1px solid #A984FF55;
     border-radius: 10px;
     color: #fff;
     text-decoration: none;
     font-family: 'JetBrains Mono', monospace;
     box-shadow: 0 0 28px rgba(169, 132, 255, 0.18);
     transition: all .2s;
   "
   onmouseover="this.style.borderColor='#A984FF'; this.style.boxShadow='0 0 38px rgba(169,132,255,0.35)';"
   onmouseout="this.style.borderColor='#A984FF55'; this.style.boxShadow='0 0 28px rgba(169,132,255,0.18)';">
  <!-- Spice mark -->
  <svg width="32" height="32" viewBox="0 0 22 22" fill="none">
    <path d="M2 8L2 2L8 2"      stroke="#A984FF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 2L20 2L20 8"   stroke="#A984FF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M2 14L2 20L8 20"   stroke="#A984FF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 20L20 20L20 14" stroke="#A984FF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="11" y1="7"    x2="11" y2="9.5"  stroke="#A984FF" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="11" y1="12.5" x2="11" y2="15"   stroke="#A984FF" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="7"  y1="11"   x2="9.5"  y2="11" stroke="#A984FF" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="12.5" y1="11" x2="15" y2="11"   stroke="#A984FF" stroke-width="1.5" stroke-linecap="round"/>
  </svg>
  <span style="display: flex; flex-direction: column; gap: 4px;">
    <span style="font-size: 11px; letter-spacing: 0.2em; color: #A984FF;">DOWNLOAD</span>
    <span style="font-size: 16px; letter-spacing: 0.08em; font-weight: 600;">SPICE v0.1.3-alpha</span>
    <span style="font-size: 10px; letter-spacing: 0.1em; color: #ffffff66;">Windows x64 · 115 MB · Portable ZIP</span>
  </span>
</a>
```

If you want a more contextual section with description + button, use this
expanded block:

```html
<section style="
  max-width: 640px; margin: 48px auto;
  padding: 32px;
  background: #050505;
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 12px;
  font-family: 'JetBrains Mono', monospace;
  color: #fff;
">
  <div style="font-size: 11px; letter-spacing: 0.25em; color: #A984FF; margin-bottom: 8px;">[ ALPHA RELEASE ]</div>
  <h2 style="font-size: 24px; letter-spacing: 0.04em; margin: 0 0 12px;">Spice</h2>
  <p style="font-size: 13px; line-height: 1.7; color: #ffffffaa; margin: 0 0 24px;">
    A hardware-level desktop overlay for gamers. Floats crosshairs, custom images, and input visualizers
    over any active game on any monitor. Anti-cheat-conscious by default — no process injection, no
    memory reads, no synthetic input.
  </p>
  <!-- paste the download button HTML from above here -->
  <div style="margin-top: 16px; font-size: 10px; color: #ffffff44; letter-spacing: 0.06em;">
    Login password (alpha): <code style="color: #A984FF;">alphatest1</code>
  </div>
</section>
```

---

## 5. Future releases

The release cadence is documented in `UPDATES.md`. Short version per release:

1. Bump version in `package.json` + `App.tsx` (search for `0.1.3`)
2. Update `CHANGELOG.md`
3. `npm run build` + `electron-packager` (full command in `UPDATES.md`)
4. Rename folder, zip it
5. `gh release create vX.Y.Z release/*.zip --title "..." --notes-file CHANGELOG.md --prerelease`
6. Upload ZIP + updated `latest.json` to `evzero.org/spice/`
7. Existing testers see the UPDATE AVAILABLE banner on next launch.

---

## 6. Optional polish

- **Code signing certificate** (~$200/yr) — removes the SmartScreen "unrecognized publisher" warning. Worth it once you exit alpha.
- **Sentry / telemetry** — currently zero. Add later if you want crash reporting.
- **GitHub Actions** — automate the build + release on tag push. Worth setting up once you've cut 3-4 manual releases and have the workflow muscle-memory.
- **Demo screenshots / GIF** — add to `README.md` and the website embed. The empty `## Screenshots` section in README is intentional placeholder.
