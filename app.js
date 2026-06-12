/* ==========================================================================
   TELEFLOW APPLICATION LOGIC
   ========================================================================== */

// Default Welcome Script
const DEFAULT_SCRIPT = {
    id: 'welcome-script',
    title: 'Welcome to Teleflow 🚀',
    content: `Welcome to Teleflow! This is a premium, high-performance teleprompter web application optimized for iPad and desktop displays.

Here are the key features and how to use them:

1. AUTO-SCROLLING & CONTROLS
   • Click the big blue "Start Prompting" button to enter prompter mode.
   • Press Spacebar or TAP ANYWHERE on the screen to Play or Pause the scroll.
   • Use the Up and Down arrow keys (or the speed slider in the HUD) to speed up or slow down.
   • Press "Esc" or tap the red "Exit" button at any time to return to this editor.

2. PROFESSIONAL MIRROR MODES
   • If you are using a professional glass teleprompter rig, you can mirror the text horizontally using the "⇄ Horizontal" toggle in the bottom control panel.
   • You can also flip the text vertically using the "⇅ Vertical" toggle.

3. COMFORTABLE READING CONTROLS
   • Customize the font size using the slider to find your perfect reading distance.
   • Adjust the margin width (Narrow, Medium, Wide) to set how wide the text runs. Keeping margins narrow helps reduce eye tracking movement, making you look more natural on camera.
   • Choose a font: Outfit (modern), Inter (default), Georgia (classic serif), or Courier (for scriptwriting format).
   • Choose from 4 high-contrast background themes: Dark, Light, Yellow-on-Black, or Green Chroma Key.

4. AUTOMATIC STATISTICS
   • Teleflow automatically estimates your reading duration in real-time as you type, based on the adjustable Words-Per-Minute (WPM) speed slider below.
   • Your scripts are saved automatically to your local browser storage, so you will never lose your work even if you close the tab.

Feel free to delete this script and paste your own script here to begin your recording! Happy speaking!`,
    updatedAt: Date.now()
};

// Application State
const state = {
    scripts: [],
    activeScriptId: null,
    wpm: 150,
    
    // Prompter Runtime State
    isPlaying: false,
    scrollSpeed: 4.5,
    textSize: 55,
    marginWidth: 'medium',
    flipHorizontal: false,
    flipVertical: false,
    fontFamily: 'Inter',
    eyelineIndicator: true,
    contrastTheme: 'dark',
    
    // Animation frame variables
    scrollPos: 0,
    lastFrameTime: 0,
    timerInterval: null,
    elapsedSeconds: 0,
    hudTimeout: null
};

// DOM Elements - Dashboard
const dashboardEl = document.getElementById('dashboard');
const scriptsListEl = document.getElementById('scripts-list');
const btnNewScript = document.getElementById('btn-new-script');
const btnImportScriptInput = document.getElementById('file-import');
const scriptTitleEl = document.getElementById('script-title');
const scriptContentEl = document.getElementById('script-content');
const btnDeleteScript = document.getElementById('btn-delete-script');
const btnLaunch = document.getElementById('btn-launch');
const statWordsEl = document.getElementById('stat-words');
const statCharsEl = document.getElementById('stat-chars');
const statDurationEl = document.getElementById('stat-duration');
const wpmSlider = document.getElementById('wpm-slider');
const wpmDisplay = document.getElementById('wpm-display');

// DOM Elements - Prompter
const prompterEl = document.getElementById('prompter');
const prompterViewport = document.getElementById('prompter-viewport');
const prompterScrollContainer = document.getElementById('prompter-scroll-container');
const prompterTextEl = document.getElementById('prompter-text');
const eyelineIndicator = document.getElementById('eyeline-indicator');
const prompterHud = document.getElementById('prompter-hud');
const btnFloatingExit = document.getElementById('btn-floating-exit');

// HUD Control Elements
const btnHudExit = document.getElementById('btn-hud-exit');
const btnHudFullscreen = document.getElementById('btn-hud-fullscreen');
const hudScriptTitle = document.getElementById('hud-script-title');
const hudProgress = document.getElementById('hud-progress');
const hudTimer = document.getElementById('hud-timer');
const btnHudRewind = document.getElementById('btn-hud-rewind');
const btnHudPlay = document.getElementById('btn-hud-play');
const iconPlay = btnHudPlay.querySelector('.icon-play');
const iconPause = btnHudPlay.querySelector('.icon-pause');
const speedSlider = document.getElementById('speed-slider');
const btnSpeedDown = document.getElementById('btn-speed-down');
const btnSpeedUp = document.getElementById('btn-speed-up');
const sizeSlider = document.getElementById('size-slider');
const marginSelector = document.getElementById('margin-selector');
const btnFlipH = document.getElementById('btn-flip-h');
const btnFlipV = document.getElementById('btn-flip-v');
const fontFamilySelect = document.getElementById('font-family-select');
const btnToggleEyeline = document.getElementById('btn-toggle-eyeline');
const themeButtons = document.querySelectorAll('.theme-btn');

/* ==========================================================================
   INITIALIZATION & PERSISTENCE
   ========================================================================== */

function init() {
    loadScriptsFromStorage();
    loadSettingsFromStorage();
    setupEventListeners();
    
    // Start scroll loop animation frame
    requestAnimationFrame(scrollLoop);
}

// Load scripts from localStorage
function loadScriptsFromStorage() {
    const stored = localStorage.getItem('teleflow_scripts');
    if (stored) {
        try {
            state.scripts = JSON.parse(stored);
        } catch (e) {
            console.error('Error parsing stored scripts', e);
            state.scripts = [];
        }
    }
    
    // Add default script if list is empty
    if (state.scripts.length === 0) {
        state.scripts.push({...DEFAULT_SCRIPT});
        saveScriptsToStorage();
    }
    
    // Set active script (last edited or first)
    const activeId = localStorage.getItem('teleflow_active_script_id');
    const activeExists = state.scripts.some(s => s.id === activeId);
    state.activeScriptId = activeExists ? activeId : state.scripts[0].id;
    
    renderScriptsList();
    loadActiveScript();
}

// Load configurations/settings from localStorage
function loadSettingsFromStorage() {
    const wpm = localStorage.getItem('teleflow_wpm');
    if (wpm) state.wpm = parseInt(wpm, 10);
    wpmSlider.value = state.wpm;
    wpmDisplay.textContent = state.wpm;

    const storedSettings = localStorage.getItem('teleflow_settings');
    if (storedSettings) {
        try {
            const settings = JSON.parse(storedSettings);
            state.scrollSpeed = settings.scrollSpeed ?? 4.5;
            state.textSize = settings.textSize ?? 55;
            state.marginWidth = settings.marginWidth ?? 'medium';
            state.flipHorizontal = settings.flipHorizontal ?? false;
            state.flipVertical = settings.flipVertical ?? false;
            state.fontFamily = settings.fontFamily ?? 'Inter';
            state.eyelineIndicator = settings.eyelineIndicator ?? true;
            state.contrastTheme = settings.contrastTheme ?? 'dark';
        } catch (e) {
            console.error('Error parsing settings', e);
        }
    }
    
    // Apply initial settings values to HUD inputs
    speedSlider.value = state.scrollSpeed;
    sizeSlider.value = state.textSize;
    fontFamilySelect.value = state.fontFamily;
    
    updateHudUi();
}

function saveScriptsToStorage() {
    localStorage.setItem('teleflow_scripts', JSON.stringify(state.scripts));
}

function saveSettingsToStorage() {
    localStorage.setItem('teleflow_settings', JSON.stringify({
        scrollSpeed: state.scrollSpeed,
        textSize: state.textSize,
        marginWidth: state.marginWidth,
        flipHorizontal: state.flipHorizontal,
        flipVertical: state.flipVertical,
        fontFamily: state.fontFamily,
        eyelineIndicator: state.eyelineIndicator,
        contrastTheme: state.contrastTheme
    }));
}

/* ==========================================================================
   SCRIPT MANAGEMENT LOGIC
   ========================================================================== */

function renderScriptsList() {
    scriptsListEl.innerHTML = '';
    
    // Sort scripts by modification date (latest first)
    const sortedScripts = [...state.scripts].sort((a, b) => b.updatedAt - a.updatedAt);
    
    sortedScripts.forEach(script => {
        const item = document.createElement('li');
        item.className = `script-item ${script.id === state.activeScriptId ? 'active' : ''}`;
        item.dataset.id = script.id;
        
        // Short content snippet
        const snippet = script.content ? script.content.substring(0, 35) + '...' : 'Empty script';
        
        item.innerHTML = `
            <div class="script-item-info">
                <span class="script-item-title">${escapeHtml(script.title || 'Untitled Script')}</span>
                <span class="script-item-meta">${snippet}</span>
            </div>
        `;
        
        item.addEventListener('click', () => {
            selectScript(script.id);
        });
        
        scriptsListEl.appendChild(item);
    });
}

function selectScript(id) {
    if (state.activeScriptId === id) return;
    
    // Save current active script title and content before switching
    saveCurrentScriptState();
    
    state.activeScriptId = id;
    localStorage.setItem('teleflow_active_script_id', id);
    
    renderScriptsList();
    loadActiveScript();
}

function loadActiveScript() {
    const script = state.scripts.find(s => s.id === state.activeScriptId);
    if (script) {
        scriptTitleEl.value = script.title || '';
        scriptContentEl.value = script.content || '';
        updateStats();
    }
}

function saveCurrentScriptState() {
    const script = state.scripts.find(s => s.id === state.activeScriptId);
    if (script) {
        const newTitle = scriptTitleEl.value.trim() || 'Untitled Script';
        const newContent = scriptContentEl.value;
        
        // Only update if changed
        if (script.title !== newTitle || script.content !== newContent) {
            script.title = newTitle;
            script.content = newContent;
            script.updatedAt = Date.now();
            saveScriptsToStorage();
            renderScriptsList();
        }
    }
}

function createNewScript() {
    saveCurrentScriptState();
    
    const newId = 'script_' + Date.now();
    const newScript = {
        id: newId,
        title: 'Untitled Script',
        content: '',
        updatedAt: Date.now()
    };
    
    state.scripts.unshift(newScript);
    state.activeScriptId = newId;
    localStorage.setItem('teleflow_active_script_id', newId);
    
    saveScriptsToStorage();
    renderScriptsList();
    loadActiveScript();
    
    scriptTitleEl.focus();
}

function deleteActiveScript() {
    if (state.scripts.length <= 1) {
        alert('You must keep at least one script.');
        return;
    }
    
    if (confirm('Are you sure you want to delete this script? This action cannot be undone.')) {
        const index = state.scripts.findIndex(s => s.id === state.activeScriptId);
        state.scripts.splice(index, 1);
        
        // Switch to the next available script
        state.activeScriptId = state.scripts[0].id;
        localStorage.setItem('teleflow_active_script_id', state.activeScriptId);
        
        saveScriptsToStorage();
        renderScriptsList();
        loadActiveScript();
    }
}

// Text file import handler
function importTextFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(evt) {
        saveCurrentScriptState();
        
        const newId = 'script_' + Date.now();
        // Remove file extension for title
        const title = file.name.replace(/\.[^/.]+$/, "");
        
        const newScript = {
            id: newId,
            title: title,
            content: evt.target.result,
            updatedAt: Date.now()
        };
        
        state.scripts.unshift(newScript);
        state.activeScriptId = newId;
        localStorage.setItem('teleflow_active_script_id', newId);
        
        saveScriptsToStorage();
        renderScriptsList();
        loadActiveScript();
        
        // Reset file input
        btnImportScriptInput.value = '';
    };
    reader.readAsText(file);
}

// Update word count, character count, and time estimate
function updateStats() {
    const text = scriptContentEl.value || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    
    statWordsEl.textContent = words;
    statCharsEl.textContent = chars;
    
    // Estimate read duration: words / (wpm / 60) in seconds
    const durationSeconds = words / (state.wpm / 60);
    const mins = Math.floor(durationSeconds / 60);
    const secs = Math.floor(durationSeconds % 60);
    statDurationEl.textContent = `${mins}m ${secs}s`;
}

/* ==========================================================================
   PROMPTER CONTROL ENGINE
   ========================================================================== */

function launchPrompter() {
    saveCurrentScriptState();
    
    const script = state.scripts.find(s => s.id === state.activeScriptId);
    if (!script || !script.content.trim()) {
        alert('Please write or import a script before starting the prompter.');
        return;
    }
    
    // Load script content into prompter container
    // Convert newlines to paragraphs for nice spacing
    const formattedHtml = script.content
        .split('\n\n')
        .map(para => `<p style="margin-bottom: 1.5em;">${escapeHtml(para).replace(/\n/g, '<br>')}</p>`)
        .join('');
    
    prompterTextEl.innerHTML = formattedHtml;
    hudScriptTitle.textContent = script.title || 'Untitled Script';
    
    // Toggle screens
    dashboardEl.classList.remove('active');
    prompterEl.classList.add('active');
    
    // Reset prompter runtime state
    state.isPlaying = false;
    state.scrollPos = 0;
    prompterScrollContainer.scrollTop = 0;
    state.elapsedSeconds = 0;
    hudTimer.textContent = '00:00';
    hudProgress.textContent = '0%';
    
    // Update play button state
    iconPlay.classList.remove('hidden');
    iconPause.classList.add('hidden');
    
    // Apply styling settings
    applyTextStyling();
    applyViewportFlipping();
    applyTheme();
    applyEyelineIndicator();
    
    // Show HUD initially
    showHud();
}

function exitPrompter() {
    // Stop scrolling
    pausePrompter();
    
    // Exit Fullscreen if active
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => console.log(err));
    }
    
    // Switch screens back
    prompterEl.classList.remove('active');
    dashboardEl.classList.add('active');
    
    // Load script changes back into dashboard
    loadActiveScript();
}

function startPrompter() {
    if (state.isPlaying) return;
    
    state.isPlaying = true;
    state.lastFrameTime = performance.now();
    
    iconPlay.classList.add('hidden');
    iconPause.classList.remove('hidden');
    
    // Start Timer
    state.timerInterval = setInterval(() => {
        state.elapsedSeconds++;
        const mins = String(Math.floor(state.elapsedSeconds / 60)).padStart(2, '0');
        const secs = String(state.elapsedSeconds % 60).padStart(2, '0');
        hudTimer.textContent = `${mins}:${secs}`;
    }, 1000);
    
    // Trigger HUD auto-hide
    resetHudTimeout();
}

function pausePrompter() {
    if (!state.isPlaying) return;
    
    state.isPlaying = false;
    iconPlay.classList.remove('hidden');
    iconPause.classList.add('hidden');
    
    // Stop Timer
    if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
    }
    
    // Bring HUD back
    showHud();
}

function togglePlayPause() {
    if (state.isPlaying) {
        pausePrompter();
    } else {
        startPrompter();
    }
}

function rewindToTop() {
    state.scrollPos = 0;
    prompterScrollContainer.scrollTop = 0;
    
    // Reset progress badge
    hudProgress.textContent = '0%';
    
    if (state.isPlaying) {
        state.lastFrameTime = performance.now();
    }
}

// 60FPS requestAnimationFrame Scroll Loop
function scrollLoop(timestamp) {
    if (state.isPlaying && prompterEl.classList.contains('active')) {
        if (!state.lastFrameTime) state.lastFrameTime = timestamp;
        const delta = (timestamp - state.lastFrameTime) / 1000; // time in seconds
        state.lastFrameTime = timestamp;
        
        // Base pixels-per-second scrolling factor
        // speed value 1 maps to 10px/s, 25 maps to 250px/s
        const speedMultiplier = state.scrollSpeed * 15;
        
        // Advance scroll position
        state.scrollPos += speedMultiplier * delta;
        
        const maxScroll = prompterScrollContainer.scrollHeight - prompterScrollContainer.clientHeight;
        
        if (state.scrollPos >= maxScroll) {
            state.scrollPos = maxScroll;
            pausePrompter();
        }
        
        prompterScrollContainer.scrollTop = state.scrollPos;
    }
    
    // Update progress percentage
    if (prompterEl.classList.contains('active')) {
        updateProgressIndicator();
    }
    
    requestAnimationFrame(scrollLoop);
}

// Keep tracking manual scrolls to sync position
prompterScrollContainer.addEventListener('scroll', () => {
    // If the difference is big, user manually dragged or swiped
    if (Math.abs(prompterScrollContainer.scrollTop - state.scrollPos) > 2.0) {
        state.scrollPos = prompterScrollContainer.scrollTop;
    }
});

function updateProgressIndicator() {
    const maxScroll = prompterScrollContainer.scrollHeight - prompterScrollContainer.clientHeight;
    if (maxScroll <= 0) {
        hudProgress.textContent = '100%';
        return;
    }
    
    const pct = Math.min(100, Math.max(0, Math.round((prompterScrollContainer.scrollTop / maxScroll) * 100)));
    hudProgress.textContent = `${pct}%`;
}

/* ==========================================================================
   HUD & VISUAL STYLING APPLICATION
   ========================================================================== */

function applyTextStyling() {
    // Size
    prompterTextEl.style.fontSize = `${state.textSize}px`;
    
    // Line height dynamically maps to size (e.g. larger text needs slightly tighter line-height)
    const lineHeightVal = 1.6;
    prompterTextEl.style.lineHeight = lineHeightVal;
    
    // Margin width
    prompterTextEl.setAttribute('data-margin', state.marginWidth);
    
    // Font Family
    prompterTextEl.style.fontFamily = `"${state.fontFamily}", Georgia, sans-serif`;
}

function applyViewportFlipping() {
    // Horizontal Mirror
    if (state.flipHorizontal) {
        prompterViewport.classList.add('flip-h');
    } else {
        prompterViewport.classList.remove('flip-h');
    }
    
    // Vertical Mirror
    if (state.flipVertical) {
        prompterViewport.classList.add('flip-v');
    } else {
        prompterViewport.classList.remove('flip-v');
    }
}

function applyTheme() {
    // Remove old classes
    prompterEl.classList.remove('theme-dark', 'theme-light', 'theme-yellow', 'theme-green');
    
    // Apply selected theme class
    prompterEl.classList.add(`theme-${state.contrastTheme}`);
}

function applyEyelineIndicator() {
    if (state.eyelineIndicator) {
        eyelineIndicator.classList.remove('hide');
    } else {
        eyelineIndicator.classList.add('hide');
    }
}

// Update HUD Buttons to match current states
function updateHudUi() {
    // Mirror buttons
    btnFlipH.classList.toggle('active', state.flipHorizontal);
    btnFlipV.classList.toggle('active', state.flipVertical);
    
    // Margin selectors
    const marginButtons = marginSelector.querySelectorAll('.btn-toggle-option');
    marginButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.margin === state.marginWidth);
    });
    
    // Eyeline button
    btnToggleEyeline.classList.toggle('active', state.eyelineIndicator);
    
    // Contrast themes buttons
    themeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === state.contrastTheme);
    });
}

/* ==========================================================================
   HUD AUTO-HIDE LOGIC
   ========================================================================== */

function showHud() {
    prompterHud.classList.remove('hidden');
    prompterHud.classList.add('active');
    btnFloatingExit.classList.remove('hidden');
    
    // Keep it open if paused. Otherwise reset hide timer.
    if (state.isPlaying) {
        resetHudTimeout();
    }
}

function hideHud() {
    if (state.isPlaying) {
        prompterHud.classList.remove('active');
        prompterHud.classList.add('hidden');
        btnFloatingExit.classList.add('hidden');
    }
}

function resetHudTimeout() {
    clearTimeout(state.hudTimeout);
    if (state.isPlaying) {
        state.hudTimeout = setTimeout(hideHud, 2500); // Hides HUD after 2.5 seconds
    }
}

// Interaction events to trigger HUD show
const showHudOnInteraction = () => {
    if (prompterEl.classList.contains('active')) {
        showHud();
    }
};

window.addEventListener('mousemove', showHudOnInteraction);
window.addEventListener('touchstart', showHudOnInteraction);

/* ==========================================================================
   EVENT LISTENERS SETUP
   ========================================================================== */

function setupEventListeners() {
    // --------------------------------------------------
    // Dashboard Events
    // --------------------------------------------------
    btnNewScript.addEventListener('click', createNewScript);
    btnDeleteScript.addEventListener('click', deleteActiveScript);
    btnLaunch.addEventListener('click', launchPrompter);
    
    scriptTitleEl.addEventListener('input', () => {
        saveCurrentScriptState();
    });
    
    scriptContentEl.addEventListener('input', () => {
        saveCurrentScriptState();
        updateStats();
    });
    
    wpmSlider.addEventListener('input', (e) => {
        state.wpm = parseInt(e.target.value, 10);
        wpmDisplay.textContent = state.wpm;
        localStorage.setItem('teleflow_wpm', state.wpm);
        updateStats();
    });
    
    btnImportScriptInput.addEventListener('change', importTextFile);
    
    // --------------------------------------------------
    // HUD & Prompter View Events
    // --------------------------------------------------
    btnHudExit.addEventListener('click', exitPrompter);
    btnFloatingExit.addEventListener('click', exitPrompter);
    
    btnHudPlay.addEventListener('click', (e) => {
        e.stopPropagation(); // Stop trigger overlay tap
        togglePlayPause();
    });
    
    btnHudRewind.addEventListener('click', (e) => {
        e.stopPropagation();
        rewindToTop();
    });
    
    btnHudFullscreen.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFullscreen();
    });
    
    // Viewport Click/Tap = Play/Pause
    prompterViewport.addEventListener('click', () => {
        togglePlayPause();
    });
    
    // Speed Controls
    speedSlider.addEventListener('input', (e) => {
        state.scrollSpeed = parseFloat(e.target.value);
        saveSettingsToStorage();
    });
    
    btnSpeedDown.addEventListener('click', (e) => {
        e.stopPropagation();
        state.scrollSpeed = Math.max(1, state.scrollSpeed - 0.5);
        speedSlider.value = state.scrollSpeed;
        saveSettingsToStorage();
    });
    
    btnSpeedUp.addEventListener('click', (e) => {
        e.stopPropagation();
        state.scrollSpeed = Math.min(25, state.scrollSpeed + 0.5);
        speedSlider.value = state.scrollSpeed;
        saveSettingsToStorage();
    });
    
    // Font Size Controls
    sizeSlider.addEventListener('input', (e) => {
        state.textSize = parseInt(e.target.value, 10);
        applyTextStyling();
        saveSettingsToStorage();
    });
    
    // Margin selector events
    marginSelector.addEventListener('click', (e) => {
        const option = e.target.closest('[data-margin]');
        if (option) {
            state.marginWidth = option.dataset.margin;
            applyTextStyling();
            updateHudUi();
            saveSettingsToStorage();
        }
    });
    
    // Flipping
    btnFlipH.addEventListener('click', (e) => {
        e.stopPropagation();
        state.flipHorizontal = !state.flipHorizontal;
        applyViewportFlipping();
        updateHudUi();
        saveSettingsToStorage();
    });
    
    btnFlipV.addEventListener('click', (e) => {
        e.stopPropagation();
        state.flipVertical = !state.flipVertical;
        applyViewportFlipping();
        updateHudUi();
        saveSettingsToStorage();
    });
    
    // Font Select
    fontFamilySelect.addEventListener('change', (e) => {
        state.fontFamily = e.target.value;
        applyTextStyling();
        saveSettingsToStorage();
    });
    
    // Eyeline Indicator toggle
    btnToggleEyeline.addEventListener('click', (e) => {
        e.stopPropagation();
        state.eyelineIndicator = !state.eyelineIndicator;
        applyEyelineIndicator();
        updateHudUi();
        saveSettingsToStorage();
    });
    
    // Theme Presets
    themeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            state.contrastTheme = btn.dataset.theme;
            applyTheme();
            updateHudUi();
            saveSettingsToStorage();
        });
    });
    
    // --------------------------------------------------
    // Key Bindings
    // --------------------------------------------------
    window.addEventListener('keydown', (e) => {
        // Only run shortcuts if the prompter screen is visible
        if (!prompterEl.classList.contains('active')) return;
        
        switch (e.key) {
            case ' ': // Spacebar
                e.preventDefault();
                togglePlayPause();
                break;
            case 'ArrowUp':
                e.preventDefault();
                state.scrollSpeed = Math.min(25, state.scrollSpeed + 0.5);
                speedSlider.value = state.scrollSpeed;
                saveSettingsToStorage();
                showHud();
                break;
            case 'ArrowDown':
                e.preventDefault();
                state.scrollSpeed = Math.max(1, state.scrollSpeed - 0.5);
                speedSlider.value = state.scrollSpeed;
                saveSettingsToStorage();
                showHud();
                break;
            case 'ArrowLeft':
                e.preventDefault();
                state.textSize = Math.max(20, state.textSize - 2);
                sizeSlider.value = state.textSize;
                applyTextStyling();
                saveSettingsToStorage();
                showHud();
                break;
            case 'ArrowRight':
                e.preventDefault();
                state.textSize = Math.min(130, state.textSize + 2);
                sizeSlider.value = state.textSize;
                applyTextStyling();
                saveSettingsToStorage();
                showHud();
                break;
            case 'Escape':
                e.preventDefault();
                exitPrompter();
                break;
            case 'r':
            case 'R':
            case 'Backspace':
                rewindToTop();
                showHud();
                break;
            case 'f':
            case 'F':
                toggleFullscreen();
                break;
        }
    });

    // --------------------------------------------------
    // Touch Gestures for iPad
    // --------------------------------------------------
    let touchStartY = 0;
    let touchStartX = 0;
    
    prompterViewport.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
    }, { passive: true });
    
    prompterViewport.addEventListener('touchend', (e) => {
        const touchEndY = e.changedTouches[0].clientY;
        const touchEndX = e.changedTouches[0].clientX;
        
        const diffY = touchStartY - touchEndY;
        const diffX = touchStartX - touchEndX;
        
        // If swipe horizontal: change speed
        if (Math.abs(diffX) > 60 && Math.abs(diffY) < 30) {
            if (diffX > 0) {
                // Swipe left: speed up
                state.scrollSpeed = Math.min(25, state.scrollSpeed + 1);
            } else {
                // Swipe right: slow down
                state.scrollSpeed = Math.max(1, state.scrollSpeed - 1);
            }
            speedSlider.value = state.scrollSpeed;
            saveSettingsToStorage();
            showHud();
        }
    }, { passive: true });
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        prompterEl.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable fullscreen: ${err.message}`);
        });
    } else {
        document.exitFullscreen().catch(err => console.log(err));
    }
}

/* ==========================================================================
   UTILITIES
   ========================================================================== */

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Run application
init();
