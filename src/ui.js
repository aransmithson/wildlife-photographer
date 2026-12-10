// Mounts the complete DOM for Wildframe — Asymmetric Cinema Homescreen,
// Streamlined HUD, Simplified 1-Wheel Viewfinder, Open Linen Polaroid Scrapbook & Field Guide
export const SVG_ICONS = {
  aperture: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M11.6 6.2L15.4 12.8M8.4 6.2H16M6.8 9L10.6 2.4M8.4 13.8L4.6 7.2M11.6 13.8H4M13.2 11L9.4 17.6"/></svg>`,
  book: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5C3 3.7 3.7 3 4.5 3H10v14H4.5C3.7 17 3 16.3 3 15.5V4.5Z"/><path d="M17 4.5C17 3.7 16.3 3 15.5 3H10v14h5.5c.8 0 1.5-.7 1.5-1.5V4.5Z"/></svg>`,
  soundOn: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="9 4.5 5 8 2.5 8 2.5 12 5 12 9 15.5 9 4.5"/><path d="M12.5 7.2a4 4 0 0 1 0 5.6"/><path d="M15.2 4.8a7.4 7.4 0 0 1 0 10.4"/></svg>`,
  soundOff: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="9 4.5 5 8 2.5 8 2.5 12 5 12 9 15.5 9 4.5"/><line x1="13" y1="7.5" x2="17.5" y2="12"/><line x1="17.5" y1="7.5" x2="13" y2="12"/></svg>`,
  settings: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="2.7"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"/></svg>`,
  leaf: `<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 3.5C11 3.5 5.5 6.8 4.5 14.5c4.5 1 11.5-1.2 12-11Z"/><path d="M4.5 14.5C7 12 10.5 9.2 14.5 6.5"/></svg>`,
  dawn: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 14.5h14"/><path d="M6 14.5a4 4 0 0 1 8 0"/><path d="M10 5v2.2M4.5 9l1.5 1.5M15.5 9L14 10.5"/></svg>`,
  midday: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4"/></svg>`,
  dusk: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 14h14"/><path d="M6.2 14a3.8 3.8 0 0 1 7.6 0"/><path d="M5 17h10"/></svg>`,
  night: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 12.2A6.2 6.2 0 0 1 7.8 4.5a6.4 6.4 0 1 0 7.7 7.7Z"/></svg>`,
  flash: `<svg viewBox="0 0 20 20" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M11 2L4.5 11H10l-1 7 6.5-9H10l1-7Z"/></svg>`,
  pine: `<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5L5.2 9h3.2L4.2 14.5h11.6L11.6 9h3.2L10 2.5Z"/><path d="M10 14.5v3"/></svg>`,
  clock: `<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M10 6v4.2l2.6 1.8"/></svg>`,
};

export function mountUI() {
  document.body.innerHTML = `
    <div id="canvas-container"></div>

    <!-- ASYMMETRIC CINEMA HOMESCREEN -->
    <section id="title-screen" class="menu-screen">
      <div class="cinema-brackets" aria-hidden="true">
        <span class="cb tl"></span>
        <span class="cb tr"></span>
        <span class="cb bl"></span>
        <span class="cb br"></span>
      </div>

      <div class="title-editorial">
        <div class="editorial-kicker">
          <span class="kicker-rule"></span>
          <span class="kicker-icon">${SVG_ICONS.aperture}</span>
          <span class="kicker-text">FIELD EXPEDITION &middot; WOODLAND MONOGRAPH</span>
        </div>

        <h1 class="game-title">Wildframe</h1>

        <p class="title-subtitle">
          Silence, glass, and patient light across thirteen wild lives.
        </p>

        <nav class="title-actions" aria-label="Main Menu">
          <button type="button" id="start-game-btn" class="btn-primary btn-editorial-primary">
            <span>Enter the Woodland</span>
            <span class="btn-arrow" aria-hidden="true">&rarr;</span>
          </button>

          <button type="button" id="title-scrapbook-btn" class="btn-editorial-link">
            <span class="link-accent"></span>
            <span class="link-icon">${SVG_ICONS.book}</span>
            <span>Field Scrapbook</span>
            <span id="title-species-pill" class="link-count">0 / 13</span>
          </button>

          <button type="button" id="title-settings-btn" class="btn-editorial-link">
            <span class="link-accent"></span>
            <span class="link-icon">${SVG_ICONS.settings}</span>
            <span>Field Settings &amp; Controls</span>
          </button>
        </nav>
      </div>

      <div id="title-film-stamp" class="title-film-stamp" aria-hidden="true">
        35MM &middot; f/2.8 &middot; DAWN LIGHT
      </div>
    </section>

    <!-- STREAMLINED EXPLORATION HUD -->
    <div id="game-hud" class="game-hud hidden">
      <div class="hud-top-left">
        <div class="hud-field-bar">
          <button type="button" id="hud-scrapbook-btn" class="hud-bar-seg hud-bar-btn" title="Open Field Scrapbook (B)">
            <span class="seg-icon">${SVG_ICONS.book}</span>
            <span id="hud-species-count">0 / 13</span>
            <kbd>B</kbd>
          </button>
          <span class="hud-bar-sep"></span>
          <div class="hud-bar-seg" title="Current Woodland Habitat">
            <span class="habitat-dot"></span>
            <span id="hud-habitat-text">Sunlit Glade</span>
          </div>
          <span class="hud-bar-sep"></span>
          <button type="button" id="hud-time-btn" class="hud-bar-seg hud-bar-btn" title="Cycle Time of Day (T)">
            <span id="hud-time-icon" class="seg-icon">${SVG_ICONS.dawn}</span>
            <span id="hud-time-text">Dawn &middot; 07:20</span>
          </button>
        </div>
      </div>

      <div class="hud-top-right">
        <div id="hud-wind-compass" class="wind-compass" title="Wind direction — stalk downwind of keen-nosed deer, foxes & badgers">
          <span class="compass-n">W</span>
          <span id="hud-wind-arrow" class="wind-needle">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
              <path d="M12 3L15.5 13L12 11L8.5 13L12 3Z" fill="currentColor"/>
              <path d="M12 11V20" stroke="currentColor" stroke-width="1.4" opacity="0.5"/>
            </svg>
          </span>
        </div>
        <button type="button" id="sound-toggle-btn" class="hud-icon-circle" title="Mute / Unmute (M)" aria-label="Toggle Sound">
          ${SVG_ICONS.soundOn}
        </button>
        <button type="button" id="hud-settings-btn" class="hud-icon-circle" title="Settings" aria-label="Settings">
          ${SVG_ICONS.settings}
        </button>
      </div>

      <!-- Adaptive Stealth Panel (Quietly dims when calm & standing) -->
      <div id="hud-stealth-panel" class="hud-stealth-panel is-calm">
        <div class="stealth-row">
          <span id="hud-posture-badge" class="posture-chip">Standing</span>
          <span id="hud-cover-badge" class="cover-chip hidden">${SVG_ICONS.leaf} Fern Cover</span>
        </div>
        <div class="noise-bar-wrap" title="Your movement noise & visibility">
          <span class="noise-label">STEALTH</span>
          <div class="noise-track">
            <div id="hud-noise-fill" class="noise-fill"></div>
          </div>
        </div>
        <div id="hud-alert-banner" class="alert-banner hidden">
          <span class="alert-dot"></span>
          <span id="hud-alert-text">Woodland Stag is alert</span>
        </div>
      </div>

      <div id="explore-reticle" class="explore-reticle"></div>

      <!-- Whisper Bottom Hint Strip (fades out gently after player raises camera once) -->
      <div id="explore-hints" class="hud-bottom-hints">
        <span><kbd>RMB</kbd> / <kbd>F</kbd> Camera</span>
        <span><kbd>C</kbd> Crouch</span>
        <span><kbd>Z</kbd> Prone</span>
        <span><kbd>T</kbd> Time</span>
        <span><kbd>B</kbd> Scrapbook</span>
      </div>
    </div>

    <!-- SIMPLIFIED 1-WHEEL OPTICAL VIEWFINDER -->
    <div id="viewfinder-overlay" class="viewfinder-overlay hidden">
      <div class="vf-frame-guide">
        <div class="vf-corner vf-tl"></div>
        <div class="vf-corner vf-tr"></div>
        <div class="vf-corner vf-bl"></div>
        <div class="vf-corner vf-br"></div>

        <div id="vf-thirds-grid" class="vf-thirds-grid">
          <span class="vf-grid-v1"></span>
          <span class="vf-grid-v2"></span>
          <span class="vf-grid-h1"></span>
          <span class="vf-grid-h2"></span>
        </div>

        <div id="vf-af-box" class="vf-af-box">
          <span class="af-bracket tl"></span>
          <span class="af-bracket tr"></span>
          <span class="af-bracket bl"></span>
          <span class="af-bracket br"></span>
          <span class="af-dot"></span>
          <span id="vf-af-label" class="vf-af-label"></span>
        </div>

        <div class="vf-top-bar">
          <div class="vf-top-left">
            <span id="vf-mode-pill" class="vf-chip vf-chip-gold">AUTO-ISO</span>
            <span id="vf-focusmode-pill" class="vf-chip">AF-S</span>
            <span id="vf-shuttertype-pill" class="vf-chip hidden">SILENT</span>
            <span id="vf-flash-pill" class="vf-chip vf-chip-warn hidden">${SVG_ICONS.flash} FLASH</span>
          </div>
          <div class="vf-top-right">
            <span id="vf-brace-wrap" class="vf-brace-wrap hidden">
              <span class="vf-brace-label">STEADY</span>
              <span class="vf-brace-track"><span id="vf-brace-fill" class="vf-brace-fill"></span></span>
            </span>
            <span id="vf-shake-warn" class="vf-warn hidden">SLOW SHUTTER</span>
          </div>
        </div>

        <!-- Right Side: Thin-Lens Depth-of-Field Rail -->
        <div class="vf-dof-rail">
          <span class="vf-dof-title">DOF</span>
          <div class="vf-dof-bar">
            <div id="vf-dof-zone" class="vf-dof-zone"></div>
            <div id="vf-dof-needle" class="vf-dof-needle"></div>
          </div>
          <span id="vf-dof-readout" class="vf-dof-readout">12.0m</span>
        </div>
      </div>

      <!-- Compact Leica-Inspired Bottom Dial Strip -->
      <div class="vf-bottom-bar">
        <div class="vf-dials">
          <div class="vf-dial active" data-dial="zoom">
            <span class="vf-dial-key">1</span>
            <div class="vf-dial-body">
              <span class="vf-dial-lbl">ZOOM</span>
              <strong id="vf-val-zoom">85mm</strong>
            </div>
          </div>

          <div class="vf-dial" data-dial="aperture">
            <span class="vf-dial-key">2</span>
            <div class="vf-dial-body">
              <span class="vf-dial-lbl">APERTURE</span>
              <strong id="vf-val-aperture">f/2.8</strong>
            </div>
          </div>

          <div class="vf-dial" data-dial="shutter">
            <span class="vf-dial-key">3</span>
            <div class="vf-dial-body">
              <span class="vf-dial-lbl">SHUTTER</span>
              <strong id="vf-val-shutter">1/500s</strong>
            </div>
          </div>

          <div class="vf-dial" data-dial="focus">
            <span class="vf-dial-key">4</span>
            <div class="vf-dial-body">
              <span class="vf-dial-lbl">FOCUS</span>
              <strong id="vf-val-focus">12.0m</strong>
            </div>
          </div>

          <div id="vf-dial-iso" class="vf-dial vf-dial-iso hidden" data-dial="iso">
            <span class="vf-dial-key">5</span>
            <div class="vf-dial-body">
              <span class="vf-dial-lbl">ISO</span>
              <strong id="vf-val-iso">400</strong>
            </div>
          </div>

          <!-- Segmented Leica-Style LED Exposure Meter -->
          <div class="vf-ev-meter" title="Exposure Meter (target 0 EV)">
            <div class="vf-ev-ticks" aria-hidden="true">
              <span>-2</span><span>&middot;</span><span>-1</span><span>&middot;</span><span class="ev-zero">0</span><span>&middot;</span><span>+1</span><span>&middot;</span><span>+2</span>
            </div>
            <div class="vf-ev-led-row">
              <div class="vf-ev-center-mark"></div>
              <div id="vf-meter-needle" class="vf-ev-indicator"></div>
            </div>
            <span id="vf-ev-val" class="vf-ev-readout">0.0 EV &middot; ISO 400</span>
          </div>
        </div>

        <div class="vf-shortcuts-bar">
          <span><kbd>Wheel</kbd> / <kbd>Q E</kbd> Adjust Active Dial</span>
          <span><kbd>1–4</kbd> / <kbd>Tab</kbd> Switch Dial</span>
          <span><kbd>R</kbd> / <kbd>MMB</kbd> Auto-Focus</span>
          <span><kbd>LMB</kbd> Snap</span>
          <span><kbd>Shift</kbd> Steady</span>
          <span><kbd>V</kbd> Pro Manual</span>
          <span id="vf-pro-hints" class="hidden"><kbd>X</kbd> Silent &middot; <kbd>L</kbd> Flash</span>
        </div>
      </div>

      <div id="shutter-flash" class="shutter-flash"></div>
    </div>

    <!-- POST-SHOT DEVELOPING POLAROID REVIEW MODAL -->
    <div id="review-modal" class="modal-backdrop modal-desk hidden" role="dialog" aria-label="Photograph Review">
      <div class="review-card">
        <div class="review-photo-col">
          <div id="review-polaroid" class="polaroid-print polaroid-review" data-mount="tape-top">
            <span class="polaroid-fastener f-a" aria-hidden="true"></span>
            <span class="polaroid-fastener f-b" aria-hidden="true"></span>
            <div class="polaroid-photo-well">
              <img id="review-photo-img" alt="Captured wildlife photograph" />
              <div class="polaroid-gloss" aria-hidden="true"></div>
            </div>
            <div class="polaroid-chin">
              <div class="polaroid-chin-left">
                <span id="review-species-name" class="hand-title">Woodland Stag</span>
                <span id="review-exif-strip" class="hand-exif">85mm &middot; f/2.8 &middot; 1/500s &middot; ISO 400</span>
              </div>
              <div class="polaroid-chin-right">
                <span id="review-stars" class="ink-stars">★★★★★</span>
                <span id="review-stamp-score" class="ink-stamp">88</span>
              </div>
            </div>
          </div>
        </div>

        <div class="review-details-col">
          <div class="review-score-header">
            <div>
              <span id="review-new-badge" class="new-species-pill hidden">NEW SPECIES LOGGED</span>
              <span id="review-grade" class="review-grade">Gallery Print</span>
              <em id="review-latin-name" class="review-latin">Cervus elaphus</em>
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
            <h4>Field Notes &amp; Critique</h4>
            <ul id="review-critiques"></ul>
          </div>

          <div class="review-actions">
            <button type="button" id="review-keep-btn" class="btn-primary">Stick in Scrapbook (Enter)</button>
            <button type="button" id="review-discard-btn" class="btn-secondary">Discard (Del)</button>
          </div>
        </div>
      </div>
    </div>

    <!-- PHYSICAL OPEN LINEN FIELD SCRAPBOOK & NATURALIST GUIDE -->
    <div id="scrapbook-modal" class="modal-backdrop modal-desk hidden" role="dialog" aria-label="Wildlife Scrapbook">
      <div class="scrapbook-stage">
        <!-- Protruding Kraft Index Tabs & Close Button -->
        <div class="book-top-tabs">
          <div class="book-index-tabs">
            <button type="button" id="tab-album-btn" class="index-tab active">
              ${SVG_ICONS.book}
              <span>Photo Scrapbook (<span id="album-count">0</span>)</span>
            </button>
            <button type="button" id="tab-guide-btn" class="index-tab">
              ${SVG_ICONS.pine}
              <span>Species Field Guide (<span id="guide-count">0/13</span>)</span>
            </button>
          </div>
          <button type="button" id="close-scrapbook-btn" class="btn-secondary btn-sm">Close Book (B / Esc)</button>
        </div>

        <!-- Hardcover Moss-Linen Binding -->
        <div class="scrapbook-book">
          <div class="book-ribbon" aria-hidden="true"></div>

          <!-- Open Archival Two-Page Cream Paper Spread -->
          <div class="scrapbook-spread">
            <div class="paper-grain" aria-hidden="true"></div>
            <div class="book-spine-shadow" aria-hidden="true"></div>

            <!-- TAB 1: TWO-PAGE POLAROID ALBUM SPREAD -->
            <div id="scrapbook-album-view" class="spread-content">
              <div class="spread-toolbar">
                <div class="album-filters">
                  <button type="button" class="paper-filter active" data-filter="all">All Prints</button>
                  <button type="button" class="paper-filter" data-filter="best">4★ &amp; 5★</button>
                  <button type="button" class="paper-filter" data-filter="wildlife">Wildlife Only</button>
                </div>
                <span id="album-stats" class="paper-meta">0 prints mounted</span>
              </div>

              <div class="two-page-album">
                <div class="book-page book-page-left">
                  <div class="page-header-note">Field Prints &mdash; Woodland Reserve</div>
                  <div id="album-page-left" class="polaroid-page-grid"></div>
                </div>
                <div class="book-page book-page-right">
                  <div class="page-header-note">Collected Sightings &amp; Notes</div>
                  <div id="album-page-right" class="polaroid-page-grid"></div>
                </div>
              </div>

              <div class="spread-pagination">
                <button type="button" id="album-prev-btn" class="page-turn-btn">&larr; Previous Spread</button>
                <span id="album-page-label" class="paper-page-num">Pages 1 &ndash; 2</span>
                <button type="button" id="album-next-btn" class="page-turn-btn">Next Spread &rarr;</button>
              </div>
            </div>

            <!-- TAB 2: SPECIES FIELD GUIDE INSIDE THE BOOK -->
            <div id="scrapbook-guide-view" class="spread-content hidden">
              <div class="spread-toolbar">
                <span class="paper-guide-intro">
                  Every creature keeps to its authentic habitat and time of day. Press <kbd class="paper-kbd">T</kbd> to shift light or call rain in Settings for rare amphibians.
                </span>
              </div>
              <div id="species-guide-grid" class="species-guide-book-grid"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- POLAROID LIGHTBOX -->
    <div id="lightbox-modal" class="modal-backdrop modal-desk hidden" role="dialog" aria-label="Photo Detail">
      <div class="lightbox-card">
        <div class="lightbox-polaroid">
          <div class="polaroid-photo-well">
            <img id="lightbox-img" alt="Saved wildlife print" />
          </div>
          <div class="lightbox-caption">
            <h3 id="lightbox-title" class="hand-title">Woodland Stag</h3>
            <p id="lightbox-sub" class="hand-exif"></p>
          </div>
        </div>
        <div class="lightbox-side">
          <h4>Field Critic Notes</h4>
          <ul id="lightbox-notes" class="lightbox-notes"></ul>
          <div class="lightbox-actions">
            <a id="lightbox-download" class="btn-primary" download="wildframe-photo.jpg">Download JPG</a>
            <button type="button" id="lightbox-delete" class="btn-danger">Peel Off</button>
            <button type="button" id="lightbox-close" class="btn-secondary">Close</button>
          </div>
        </div>
      </div>
    </div>

    <!-- SETTINGS SCREEN -->
    <section id="settings-screen" class="settings-screen hidden" role="region" aria-label="Settings">
      <div class="settings-container">
        <header class="settings-topbar">
          <button type="button" id="close-settings-btn" class="btn-secondary">&larr; Back</button>
          <div class="settings-title-group">
            <span class="settings-eyebrow">Field Conditions &amp; Optics</span>
            <h2>Settings</h2>
          </div>
          <button type="button" id="done-settings-btn" class="btn-primary">Apply &amp; Return</button>
        </header>

        <div class="settings-grid">
          <div class="settings-section-card">
            <h3>Time of Day &amp; Weather</h3>
            <p class="card-hint">Wildlife emerges strictly during authentic active hours &amp; weather.</p>
            <div class="btn-row btn-row-4">
              <button type="button" class="preset-btn active" data-mood="dawn">${SVG_ICONS.dawn} Dawn</button>
              <button type="button" class="preset-btn" data-mood="midday">${SVG_ICONS.midday} Day</button>
              <button type="button" class="preset-btn" data-mood="dusk">${SVG_ICONS.dusk} Dusk</button>
              <button type="button" class="preset-btn" data-mood="night">${SVG_ICONS.night} Night</button>
            </div>

            <div class="settings-toggle-row">
              <span>Natural Day / Night Cycle</span>
              <button type="button" id="settings-daycycle-toggle" class="btn-secondary btn-sm">Active</button>
            </div>
            <div class="settings-toggle-row">
              <span>Woodland Rain Shower (Fire Salamander)</span>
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
            <h3>Camera Assists &amp; Ambience</h3>
            <div class="settings-toggle-row">
              <span>Viewfinder Focus Peaking</span>
              <button type="button" id="settings-peaking-toggle" class="btn-secondary btn-sm">On</button>
            </div>
            <div class="settings-toggle-row">
              <span>Rule-of-Thirds Composition Grid</span>
              <button type="button" id="settings-grid-toggle" class="btn-secondary btn-sm">On</button>
            </div>
            <div class="control-group">
              <div class="control-label">
                <label for="wind-strength">Canopy Breeze</label>
                <span id="wind-strength-val">1.0&times;</span>
              </div>
              <input id="wind-strength" type="range" min="0" max="2.2" step="0.05" value="1.0" />
            </div>
            <div class="control-group">
              <div class="control-label">
                <label for="forest-density">Tree Density</label>
                <span id="forest-density-val">1.00&times;</span>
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
              <span>Woodland Soundscape</span>
              <button type="button" id="settings-sound-toggle" class="btn-secondary btn-sm">On</button>
            </div>
          </div>

          <div class="settings-section-card settings-controls-card">
            <h3>Simplified Camera &amp; Stalking Controls</h3>
            <div class="controls-ref-grid">
              <div class="ctrl-row"><span>Walk / Stalk</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></div>
              <div class="ctrl-row"><span>Crouch / Prone Crawl</span><span><kbd>C</kbd> / <kbd>Z</kbd></span></div>
              <div class="ctrl-row"><span>Raise / Lower Camera</span><span><kbd>Right-Click</kbd> or <kbd>F</kbd></span></div>
              <div class="ctrl-row"><span>Take Photograph</span><span><kbd>Left-Click</kbd> or <kbd>Space</kbd></span></div>
              <div class="ctrl-row"><span>Adjust Active Lens Dial</span><span><kbd>Mouse Wheel</kbd> or <kbd>Q</kbd><kbd>E</kbd></span></div>
              <div class="ctrl-row"><span>Select Lens Dial (Zoom / f-stop / Shutter / Focus)</span><span><kbd>1</kbd>–<kbd>4</kbd> or <kbd>Tab</kbd></span></div>
              <div class="ctrl-row"><span>Instant Auto-Focus Lock</span><span><kbd>R</kbd> or <kbd>Middle-Click</kbd></span></div>
              <div class="ctrl-row"><span>Steady Telephoto Brace</span><span><kbd>Hold Shift</kbd></span></div>
              <div class="ctrl-row"><span>Auto-ISO / Pro Manual (ISO, Silent X, Flash L)</span><span><kbd>V</kbd></span></div>
              <div class="ctrl-row"><span>Cycle Time of Day</span><span><kbd>T</kbd></span></div>
              <div class="ctrl-row"><span>Field Scrapbook &amp; Guide</span><span><kbd>B</kbd></span></div>
              <div class="ctrl-row"><span>Mute / Pause</span><span><kbd>M</kbd> / <kbd>Esc</kbd></span></div>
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
        <p id="pause-summary" class="pause-summary">Dawn &middot; 0 / 13 Species &middot; 0 Prints</p>
        <div class="pause-actions">
          <button type="button" id="resume-btn" class="btn-primary">Resume Stalking</button>
          <button type="button" id="pause-scrapbook-btn" class="btn-secondary">Open Field Scrapbook</button>
          <button type="button" id="pause-settings-btn" class="btn-secondary">Settings &amp; Controls</button>
          <button type="button" id="pause-title-btn" class="btn-secondary">Return to Title</button>
        </div>
      </div>
    </div>

    <!-- STATUS TOAST -->
    <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>
  `;
}
