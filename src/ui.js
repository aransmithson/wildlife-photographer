// Mounts the complete DOM for Wildframe — Woodland Wildlife Photography
export function mountUI() {
  document.body.innerHTML = `
    <div id="canvas-container"></div>

    <!-- TITLE SCREEN -->
    <section id="title-screen" class="menu-screen">
      <div class="title-card">
        <div class="title-emblem">
          <img src="/icon.svg" alt="Wildframe Aperture Emblem" width="84" height="84" />
        </div>
        <p class="title-eyebrow">Chiaroscuro Woodland Field Photography</p>
        <h1 class="game-title">Wildframe</h1>
        <p class="title-subtitle">
          Step beneath shadowed emerald canopies &amp; drifting mist. Stalk 13 woodland species across
          obsidian brooks, silver birch groves &amp; moonlit ruins—mastering aperture, shutter speed,
          depth of field &amp; optical zoom to curate your fine-art field gallery.
        </p>

        <div class="title-actions">
          <button type="button" id="start-game-btn" class="btn-primary btn-lg">Enter the Woodland</button>
          <button type="button" id="title-scrapbook-btn" class="btn-secondary">Open Scrapbook</button>
          <button type="button" id="title-settings-btn" class="btn-secondary">Settings</button>
        </div>

        <div class="title-quick-keys">
          <span><kbd>WASD</kbd> Stalk</span>
          <span><kbd>C</kbd> Crouch</span>
          <span><kbd>Z</kbd> Prone Crawl</span>
          <span><kbd>Right-Click</kbd> / <kbd>F</kbd> Viewfinder</span>
          <span><kbd>Left-Click</kbd> Shutter</span>
          <span><kbd>B</kbd> Scrapbook</span>
        </div>
      </div>
    </section>

    <!-- EXPLORATION HUD -->
    <div id="game-hud" class="game-hud hidden">
      <div class="hud-top-left">
        <button type="button" id="hud-scrapbook-btn" class="hud-pill hud-btn" title="Open Scrapbook & Field Guide (B)">
          <span class="pill-icon">📷</span>
          <span id="hud-species-count">0 / 13 Species</span>
          <kbd>B</kbd>
        </button>
        <div id="hud-habitat-badge" class="hud-pill hud-habitat">
          <span class="habitat-dot"></span>
          <span id="hud-habitat-text">Sunlit Glade</span>
        </div>
        <div id="hud-time-badge" class="hud-pill hud-time">
          <span id="hud-time-icon">☀️</span>
          <span id="hud-time-text">Sunlit Day · 12:00</span>
        </div>
      </div>

      <div class="hud-top-right">
        <div id="hud-wind-pill" class="hud-pill hud-wind" title="Wind blows in this direction — stalk downwind of deer, foxes & badgers!">
          <span class="wind-label">WIND</span>
          <span id="hud-wind-arrow" class="wind-arrow">↑</span>
        </div>
        <button type="button" id="sound-toggle-btn" class="hud-pill hud-icon-btn" title="Mute / Unmute (M)">🔊</button>
        <button type="button" id="hud-settings-btn" class="hud-pill hud-icon-btn" title="Settings">⚙</button>
      </div>

      <!-- Stealth & Alertness Strip (Bottom-Left) -->
      <div class="hud-stealth-panel">
        <div class="stealth-row">
          <span id="hud-posture-badge" class="posture-chip">Standing</span>
          <span id="hud-cover-badge" class="cover-chip hidden">🌿 Fern Cover</span>
        </div>
        <div class="noise-bar-wrap" title="Your movement sound & visibility">
          <span class="noise-label">STEALTH</span>
          <div class="noise-track">
            <div id="hud-noise-fill" class="noise-fill"></div>
          </div>
        </div>
        <div id="hud-alert-banner" class="alert-banner hidden">
          <span class="alert-dot"></span>
          <span id="hud-alert-text">Woodland Stag is alert!</span>
        </div>
      </div>

      <!-- Center Exploration Reticle -->
      <div id="explore-reticle" class="explore-reticle"></div>

      <!-- Bottom Quick Hints -->
      <div id="explore-hints" class="hud-bottom-hints">
        <span><kbd>RMB</kbd> / <kbd>F</kbd> Raise Camera</span>
        <span><kbd>C</kbd> Crouch</span>
        <span><kbd>Z</kbd> Prone</span>
        <span><kbd>1–4</kbd> Time of Day</span>
        <span><kbd>B</kbd> Scrapbook</span>
        <span><kbd>Esc</kbd> Pause</span>
      </div>
    </div>

    <!-- OPTICAL DSLR VIEWFINDER OVERLAY (Shown while aiming camera) -->
    <div id="viewfinder-overlay" class="viewfinder-overlay hidden">
      <!-- 3:2 Frame Crop Bars & Corner Brackets -->
      <div class="vf-frame-guide">
        <div class="vf-corner vf-tl"></div>
        <div class="vf-corner vf-tr"></div>
        <div class="vf-corner vf-bl"></div>
        <div class="vf-corner vf-br"></div>

        <!-- Rule-of-Thirds Grid -->
        <div id="vf-thirds-grid" class="vf-thirds-grid">
          <span class="vf-grid-v1"></span>
          <span class="vf-grid-v2"></span>
          <span class="vf-grid-h1"></span>
          <span class="vf-grid-h2"></span>
        </div>

        <!-- Center Autofocus Reticle -->
        <div id="vf-af-box" class="vf-af-box">
          <span class="af-bracket tl"></span>
          <span class="af-bracket tr"></span>
          <span class="af-bracket bl"></span>
          <span class="af-bracket br"></span>
          <span class="af-dot"></span>
          <span id="vf-af-label" class="vf-af-label"></span>
        </div>

        <!-- Top Viewfinder Status Pills -->
        <div class="vf-top-bar">
          <div class="vf-top-left">
            <span id="vf-mode-pill" class="vf-chip vf-chip-gold">A · APERTURE PRIORITY</span>
            <span id="vf-focusmode-pill" class="vf-chip">AF-S</span>
            <span id="vf-shuttertype-pill" class="vf-chip">MECH</span>
            <span id="vf-flash-pill" class="vf-chip hidden">⚡ FLASH</span>
            <span id="vf-peak-pill" class="vf-chip active">PEAK</span>
          </div>
          <div class="vf-top-right">
            <span id="vf-brace-wrap" class="vf-brace-wrap">
              <span class="vf-brace-label">STEADY</span>
              <span class="vf-brace-track"><span id="vf-brace-fill" class="vf-brace-fill"></span></span>
            </span>
            <span id="vf-shake-warn" class="vf-warn hidden">⚠ SLOW SHUTTER</span>
          </div>
        </div>

        <!-- Right Side: Depth-of-Field Scale -->
        <div class="vf-dof-rail">
          <span class="vf-dof-title">DOF</span>
          <div class="vf-dof-bar">
            <div id="vf-dof-zone" class="vf-dof-zone"></div>
            <div id="vf-dof-needle" class="vf-dof-needle"></div>
          </div>
          <span id="vf-dof-readout" class="vf-dof-readout">12.0m</span>
        </div>
      </div>

      <!-- Bottom Camera Readout Strip (Authentic Mirrorless/DSLR Telemetry) -->
      <div class="vf-bottom-bar">
        <div class="vf-dials">
          <div class="vf-metric" title="Focal Length / Zoom: Mouse Wheel or [ / ]">
            <span class="vf-metric-lbl">ZOOM <kbd>Wheel</kbd></span>
            <strong id="vf-val-zoom">85mm</strong>
          </div>
          <div class="vf-metric" title="Aperture (f-stop & Bokeh DOF): Up / Down Arrows">
            <span class="vf-metric-lbl">APERTURE <kbd>↑↓</kbd></span>
            <strong id="vf-val-aperture">f/2.8</strong>
          </div>
          <div class="vf-metric" title="Shutter Speed: Left / Right Arrows">
            <span class="vf-metric-lbl">SHUTTER <kbd>←→</kbd></span>
            <strong id="vf-val-shutter">1/500s</strong>
          </div>
          <div class="vf-metric" title="ISO Sensitivity: - / = keys">
            <span class="vf-metric-lbl">ISO <kbd>- / +</kbd></span>
            <strong id="vf-val-iso">400</strong>
          </div>
          <div class="vf-metric" title="Focus Distance: Q / E (or R for Auto-Focus)">
            <span class="vf-metric-lbl">FOCUS <kbd>Q/E · R</kbd></span>
            <strong id="vf-val-focus">12.0m</strong>
          </div>
        </div>

        <!-- Exposure Meter (-3 ... 0 ... +3 EV) -->
        <div class="vf-meter-wrap" title="Exposure Meter (aim near 0 EV for balanced brightness)">
          <div class="vf-meter-scale">
            <span>-3</span><span>-2</span><span>-1</span><span class="ev-zero">0</span><span>+1</span><span>+2</span><span>+3</span>
          </div>
          <div class="vf-meter-track">
            <div class="vf-meter-center"></div>
            <div id="vf-meter-needle" class="vf-meter-needle"></div>
          </div>
          <span id="vf-ev-val" class="vf-ev-val">0.0 EV</span>
        </div>

        <div class="vf-shortcuts-bar">
          <span><kbd>LMB</kbd> Snap Photo</span>
          <span><kbd>R</kbd> Auto-Focus</span>
          <span><kbd>V</kbd> Auto/Manual</span>
          <span><kbd>X</kbd> Silent</span>
          <span><kbd>L</kbd> Flash</span>
          <span><kbd>P</kbd> Peaking</span>
          <span><kbd>G</kbd> Grid</span>
          <span><kbd>Shift</kbd> Brace</span>
        </div>
      </div>

      <!-- Shutter Flash Veil -->
      <div id="shutter-flash" class="shutter-flash"></div>
    </div>

    <!-- POST-SHOT PHOTO REVIEW MODAL -->
    <div id="review-modal" class="modal-backdrop hidden" role="dialog" aria-label="Photograph Review">
      <div class="review-card">
        <div class="review-photo-col">
          <div class="polaroid-frame">
            <img id="review-photo-img" alt="Captured wildlife photograph" />
            <div class="polaroid-caption">
              <div class="polaroid-title-row">
                <strong id="review-species-name">Woodland Stag</strong>
                <span id="review-stars" class="star-strip">★★★★★</span>
              </div>
              <div class="polaroid-meta-row">
                <em id="review-latin-name">Cervus elaphus</em>
                <span id="review-exif-strip" class="exif-mono">85mm · f/2.8 · 1/500s · ISO 400</span>
              </div>
            </div>
          </div>
        </div>

        <div class="review-details-col">
          <div class="review-score-header">
            <div>
              <span id="review-new-badge" class="new-species-pill hidden">★ NEW SPECIES LOGGED</span>
              <span id="review-grade" class="review-grade">Gallery Print</span>
            </div>
            <div class="review-score-circle">
              <span id="review-total-score">88</span>
              <small>/100</small>
            </div>
          </div>

          <div class="score-bars">
            <div class="score-bar-row"><span>Framing</span><div class="sbar"><div id="bar-framing"></div></div><strong id="val-framing">24/25</strong></div>
            <div class="score-bar-row"><span>Focus &amp; DOF</span><div class="sbar"><div id="bar-focus"></div></div><strong id="val-focus">19/20</strong></div>
            <div class="score-bar-row"><span>Exposure</span><div class="sbar"><div id="bar-exposure"></div></div><strong id="val-exposure">18/20</strong></div>
            <div class="score-bar-row"><span>Sharpness</span><div class="sbar"><div id="bar-sharpness"></div></div><strong id="val-sharpness">14/15</strong></div>
            <div class="score-bar-row"><span>Artistry &amp; Pose</span><div class="sbar"><div id="bar-artistry"></div></div><strong id="val-artistry">16/20</strong></div>
          </div>

          <div class="critic-box">
            <h4>Field Critic Notes</h4>
            <ul id="review-critiques"></ul>
          </div>

          <div class="review-actions">
            <button type="button" id="review-keep-btn" class="btn-primary">Keep in Scrapbook (Enter)</button>
            <button type="button" id="review-discard-btn" class="btn-secondary">Discard Shot (Del)</button>
          </div>
        </div>
      </div>
    </div>

    <!-- SCRAPBOOK & SPECIES FIELD GUIDE MODAL -->
    <div id="scrapbook-modal" class="modal-backdrop hidden" role="dialog" aria-label="Wildlife Scrapbook">
      <div class="scrapbook-shell">
        <header class="scrapbook-header">
          <div class="scrapbook-title-group">
            <span class="settings-eyebrow">Archival Monograph</span>
            <h2>Wildlife Gallery &amp; Scrapbook</h2>
          </div>
          <div class="scrapbook-tabs">
            <button type="button" id="tab-album-btn" class="tab-btn active">Photo Album (<span id="album-count">0</span>)</button>
            <button type="button" id="tab-guide-btn" class="tab-btn">Species Guide (<span id="guide-count">0/13</span>)</button>
          </div>
          <button type="button" id="close-scrapbook-btn" class="btn-secondary">Close (B / Esc)</button>
        </header>

        <!-- TAB 1: PHOTO ALBUM -->
        <div id="scrapbook-album-view" class="scrapbook-body">
          <div class="album-toolbar">
            <div class="album-filters">
              <button type="button" class="filter-chip active" data-filter="all">All Photos</button>
              <button type="button" class="filter-chip" data-filter="best">4★ &amp; 5★ Prints</button>
              <button type="button" class="filter-chip" data-filter="wildlife">Wildlife Only</button>
            </div>
            <span id="album-stats" class="album-stats">0 photos saved</span>
          </div>
          <div id="album-grid" class="album-grid"></div>
        </div>

        <!-- TAB 2: SPECIES FIELD GUIDE -->
        <div id="scrapbook-guide-view" class="scrapbook-body hidden">
          <p class="guide-intro">
            Every species sticks to its authentic woodland habitat and active time of day. Use keys <kbd>1</kbd>–<kbd>4</kbd> or Settings to shift time of day, or trigger rain for rare amphibians!
          </p>
          <div id="species-guide-grid" class="species-guide-grid"></div>
        </div>
      </div>
    </div>

    <!-- FULL-SIZE PHOTO LIGHTBOX -->
    <div id="lightbox-modal" class="modal-backdrop hidden" role="dialog" aria-label="Photo Detail">
      <div class="lightbox-card">
        <img id="lightbox-img" alt="Saved wildlife print" />
        <div class="lightbox-meta">
          <div>
            <h3 id="lightbox-title">Woodland Stag</h3>
            <p id="lightbox-sub" class="exif-mono"></p>
            <ul id="lightbox-notes" class="lightbox-notes"></ul>
          </div>
          <div class="lightbox-actions">
            <a id="lightbox-download" class="btn-primary" download="wildframe-photo.jpg">Download JPG</a>
            <button type="button" id="lightbox-delete" class="btn-danger">Delete</button>
            <button type="button" id="lightbox-close" class="btn-secondary">Close</button>
          </div>
        </div>
      </div>
    </div>

    <!-- SETTINGS SCREEN -->
    <section id="settings-screen" class="settings-screen hidden" role="region" aria-label="Settings">
      <div class="settings-container">
        <header class="settings-topbar">
          <button type="button" id="close-settings-btn" class="btn-secondary">← Back</button>
          <div class="settings-title-group">
            <span class="settings-eyebrow">Field Conditions &amp; Gear</span>
            <h2>Settings</h2>
          </div>
          <button type="button" id="done-settings-btn" class="btn-primary">Apply &amp; Return</button>
        </header>

        <div class="settings-grid">
          <div class="settings-section-card">
            <h3>Time of Day &amp; Weather</h3>
            <p class="card-hint">Animals emerge strictly during their natural active hours &amp; weather.</p>
            <div class="btn-row btn-row-4">
              <button type="button" class="preset-btn" data-mood="dawn">🌅 Dawn</button>
              <button type="button" class="preset-btn active" data-mood="midday">☀️ Day</button>
              <button type="button" class="preset-btn" data-mood="dusk">🌇 Dusk</button>
              <button type="button" class="preset-btn" data-mood="night">🌙 Night</button>
            </div>

            <div class="settings-toggle-row">
              <span>Natural Day / Night Cycle</span>
              <button type="button" id="settings-daycycle-toggle" class="btn-secondary btn-sm">Active</button>
            </div>
            <div class="settings-toggle-row">
              <span>Woodland Rain Shower (Fire Salamander!)</span>
              <button type="button" id="settings-rain-btn" class="btn-secondary btn-sm">Call Rain Shower</button>
            </div>
            <div class="control-group">
              <div class="control-label">
                <label for="dof-strength">Depth-of-Field Bokeh Strength</label>
                <span id="dof-strength-val">100%</span>
              </div>
              <input id="dof-strength" type="range" min="0.4" max="1.6" step="0.05" value="1.0" />
            </div>
          </div>

          <div class="settings-section-card">
            <h3>Woodland &amp; Audio</h3>
            <div class="control-group">
              <div class="control-label">
                <label for="wind-strength">Canopy Breeze</label>
                <span id="wind-strength-val">1.0×</span>
              </div>
              <input id="wind-strength" type="range" min="0" max="2.2" step="0.05" value="1.0" />
            </div>
            <div class="control-group">
              <div class="control-label">
                <label for="forest-density">Tree Density</label>
                <span id="forest-density-val">1.00×</span>
              </div>
              <input id="forest-density" type="range" min="0.6" max="1.45" step="0.05" value="1.0" />
            </div>
            <div class="control-group">
              <div class="control-label">
                <label for="sound-volume">Ambience &amp; Camera Volume</label>
                <span id="sound-volume-val">72%</span>
              </div>
              <input id="sound-volume" type="range" min="0" max="1" step="0.05" value="0.72" />
            </div>
            <div class="settings-toggle-row">
              <span>Soundscape</span>
              <button type="button" id="settings-sound-toggle" class="btn-secondary btn-sm">On</button>
            </div>
          </div>

          <div class="settings-section-card settings-controls-card">
            <h3>Photography &amp; Stalking Controls</h3>
            <div class="controls-ref-grid">
              <div class="ctrl-row"><span>Walk / Stalk</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></div>
              <div class="ctrl-row"><span>Crouch / Prone Crawl</span><span><kbd>C</kbd> / <kbd>Z</kbd></span></div>
              <div class="ctrl-row"><span>Raise / Lower Camera</span><span><kbd>Right-Click</kbd> or <kbd>F</kbd></span></div>
              <div class="ctrl-row"><span>Take Photograph</span><span><kbd>Left-Click</kbd></span></div>
              <div class="ctrl-row"><span>Optical Zoom (28–400mm)</span><span><kbd>Scroll</kbd> or <kbd>[</kbd><kbd>]</kbd></span></div>
              <div class="ctrl-row"><span>Aperture (f/1.4 – f/22)</span><span><kbd>↑</kbd> / <kbd>↓</kbd></span></div>
              <div class="ctrl-row"><span>Shutter Speed</span><span><kbd>←</kbd> / <kbd>→</kbd></span></div>
              <div class="ctrl-row"><span>ISO Sensitivity</span><span><kbd>-</kbd> / <kbd>+</kbd></span></div>
              <div class="ctrl-row"><span>Manual Focus / Autofocus</span><span><kbd>Q</kbd><kbd>E</kbd> / <kbd>R</kbd></span></div>
              <div class="ctrl-row"><span>Auto (A) / Manual (M)</span><span><kbd>V</kbd></span></div>
              <div class="ctrl-row"><span>Silent Shutter / Flash</span><span><kbd>X</kbd> / <kbd>L</kbd></span></div>
              <div class="ctrl-row"><span>Peaking / Grid / Brace</span><span><kbd>P</kbd> / <kbd>G</kbd> / <kbd>Shift</kbd></span></div>
              <div class="ctrl-row"><span>Scrapbook &amp; Field Guide</span><span><kbd>B</kbd></span></div>
              <div class="ctrl-row"><span>Time of Day Presets</span><span><kbd>1</kbd>–<kbd>4</kbd></span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PAUSE MENU -->
    <div id="pause-modal" class="modal-backdrop hidden" role="dialog" aria-label="Paused">
      <div class="pause-card">
        <p class="settings-eyebrow">Expedition Paused</p>
        <h2>Wildframe</h2>
        <div class="pause-actions">
          <button type="button" id="resume-btn" class="btn-primary">Resume Stalking</button>
          <button type="button" id="pause-scrapbook-btn" class="btn-secondary">Scrapbook &amp; Field Guide</button>
          <button type="button" id="pause-settings-btn" class="btn-secondary">Settings &amp; Controls</button>
          <button type="button" id="pause-title-btn" class="btn-secondary">Return to Title</button>
        </div>
      </div>
    </div>

    <!-- STATUS TOAST -->
    <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>
  `;
}
