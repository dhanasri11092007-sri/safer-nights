/**
 * Safer Nights - Client Application
 * Offline-first, mobile-friendly hackathon prototype.
 * Simple English, accessible UI, honest demo states.
 */

(function () {
  'use strict';

  // ================= STORAGE KEYS & STATE =================
  const STORAGE_KEY_TRIP = 'safer_nights_active_trip';
  const STORAGE_KEY_EMERGENCY = 'safer_nights_emergency_num';

  let activeTrip = null;
  let timerInterval = null;
  let isSpeechSpeaking = false;

  // DOM Elements - Views
  const views = {
    home: document.getElementById('view-home'),
    plan: document.getElementById('view-plan'),
    review: document.getElementById('view-review'),
    active: document.getElementById('view-active'),
    help: document.getElementById('view-help'),
    tips: document.getElementById('view-tips'),
    privacy: document.getElementById('view-privacy')
  };

  // Nav buttons
  const navBtns = {
    home: document.getElementById('nav-btn-home'),
    plan: document.getElementById('nav-btn-plan'),
    tips: document.getElementById('nav-btn-tips'),
    privacy: document.getElementById('nav-btn-privacy'),
    help: document.getElementById('nav-btn-help'),
    brand: document.getElementById('nav-brand'),
    globalHelp: document.getElementById('global-help-btn')
  };

  const navTripLabel = document.getElementById('nav-trip-label');

  // Active Trip Top Bar
  const activeTripBar = document.getElementById('active-trip-bar');
  const barDestinationName = document.getElementById('bar-destination-name');
  const barViewTripBtn = document.getElementById('bar-view-trip-btn');

  // Offline Banner Elements
  const offlineBanner = document.getElementById('offline-banner');
  const offlineBannerText = document.getElementById('offline-banner-text');
  const dismissBannerBtn = document.getElementById('dismiss-banner-btn');

  // Plan Form Elements
  const tripForm = document.getElementById('trip-form');
  const inputStart = document.getElementById('trip-start');
  const inputDestination = document.getElementById('trip-destination');
  const inputArrivalTime = document.getElementById('trip-arrival-time');
  const inputTrustedName = document.getElementById('trip-trusted-name');
  const inputTrustedContact = document.getElementById('trip-trusted-contact');
  const inputShareLocation = document.getElementById('trip-share-location');
  const locationStatusBadge = document.getElementById('location-status-badge');
  const formErrorAlert = document.getElementById('form-error-alert');
  const formErrorText = document.getElementById('form-error-text');
  const fillSampleBtn = document.getElementById('fill-sample-btn');

  // Review Elements
  const reviewStart = document.getElementById('review-start');
  const reviewDestination = document.getElementById('review-destination');
  const reviewTime = document.getElementById('review-time');
  const reviewPerson = document.getElementById('review-person');
  const reviewContact = document.getElementById('review-contact');
  const reviewLocation = document.getElementById('review-location');
  const startTripConfirmedBtn = document.getElementById('start-trip-confirmed-btn');
  const reviewChangeBtn = document.getElementById('review-change-btn');
  const reviewBackBtn = document.getElementById('review-back-btn');

  // Active Trip Elements
  const activeArrivalTime = document.getElementById('active-arrival-time');
  const activeCountdown = document.getElementById('active-countdown');
  const activeDestText = document.getElementById('active-dest-text');
  const activeTrustedText = document.getElementById('active-trusted-text');
  const activeLocationText = document.getElementById('active-location-text');
  const actionSafeBtn = document.getElementById('action-safe-btn');
  const actionMoreTimeBtn = document.getElementById('action-more-time-btn');
  const actionToggleLocationBtn = document.getElementById('action-toggle-location-btn');
  const toggleLocBtnText = document.getElementById('toggle-loc-btn-text');
  const actionEndTripBtn = document.getElementById('action-end-trip-btn');
  const sendRealSmsLink = document.getElementById('send-real-sms-link');

  // Help View Elements
  const currentEmergencyNumber = document.getElementById('current-emergency-number');
  const emergencySelect = document.getElementById('emergency-select');
  const callEmergencyBtn = document.getElementById('call-emergency-btn');
  const callEmergencyBtnText = document.getElementById('call-emergency-btn-text');
  const helpTrustedName = document.getElementById('help-trusted-name');
  const helpTrustedContact = document.getElementById('help-trusted-contact');
  const helpCallTrustedBtn = document.getElementById('help-call-trusted-btn');
  const helpTextTrustedBtn = document.getElementById('help-text-trusted-btn');
  const helpGotoTipsBtn = document.getElementById('help-goto-tips-btn');
  const tipsNeedHelpBtn = document.getElementById('tips-need-help-btn');

  // Safe Modal Elements
  const safeModal = document.getElementById('safe-modal');
  const modalSmsBtn = document.getElementById('modal-sms-btn');
  const modalEndSafeTripBtn = document.getElementById('modal-end-safe-trip-btn');

  // Text-To-Speech Button
  const speakPageBtn = document.getElementById('speak-page-btn');

  // Toast
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  let toastTimer = null;

  // Stored pending review trip data
  let pendingTripData = null;

  // ================= INITIALIZATION =================
  function init() {
    registerServiceWorker();
    setupNetworkListeners();
    loadStoredTrip();
    setupEventListeners();
    setupEmergencyNumbers();
    setDefaultArrivalTime();
  }

  // ================= SERVICE WORKER REGISTRATION =================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
          .then((registration) => {
            console.log('[Safer Nights] Service Worker registered:', registration.scope);
          })
          .catch((error) => {
            console.warn('[Safer Nights] Service Worker registration failed:', error);
          });
      });
    }
  }

  // ================= OFFLINE & ONLINE MONITORING =================
  function setupNetworkListeners() {
    function updateNetworkStatus() {
      if (!navigator.onLine) {
        offlineBanner.classList.remove('hidden', 'banner-online');
        offlineBannerText.textContent = 'You are offline. Some features may not work (phone calls and messages need cellular signal).';
      } else {
        // Show temporary online restored message if banner was visible
        if (!offlineBanner.classList.contains('hidden')) {
          offlineBanner.classList.add('banner-online');
          offlineBannerText.textContent = 'You are back online!';
          setTimeout(() => {
            offlineBanner.classList.add('hidden');
            offlineBanner.classList.remove('banner-online');
          }, 3500);
        }
      }
    }

    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    // Initial check
    if (!navigator.onLine) {
      updateNetworkStatus();
    }

    if (dismissBannerBtn) {
      dismissBannerBtn.addEventListener('click', () => {
        offlineBanner.classList.add('hidden');
      });
    }
  }

  // ================= VIEW NAVIGATION =================
  function showView(viewName) {
    // Stop any ongoing speech when switching views
    stopSpeaking();

    // Hide all views
    Object.values(views).forEach((v) => {
      if (v) v.classList.remove('active');
    });

    // Remove active class from nav items
    Object.values(navBtns).forEach((b) => {
      if (b && b.classList) b.classList.remove('active');
    });

    const targetView = views[viewName];
    if (targetView) {
      targetView.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Highlight bottom nav matching tab
    if (viewName === 'home' && navBtns.home) navBtns.home.classList.add('active');
    if ((viewName === 'plan' || viewName === 'active' || viewName === 'review') && navBtns.plan) {
      navBtns.plan.classList.add('active');
    }
    if (viewName === 'tips' && navBtns.tips) navBtns.tips.classList.add('active');
    if (viewName === 'privacy' && navBtns.privacy) navBtns.privacy.classList.add('active');
    if (viewName === 'help' && navBtns.help) navBtns.help.classList.add('active');

    // Update active trip notification bar
    updateActiveTripBarVisibility(viewName);
  }

  function updateActiveTripBarVisibility(currentView) {
    if (!activeTripBar) return;
    if (activeTrip && currentView !== 'active') {
      activeTripBar.classList.remove('hidden');
      if (barDestinationName) {
        barDestinationName.textContent = activeTrip.destination || 'Home';
      }
    } else {
      activeTripBar.classList.add('hidden');
    }
  }

  // ================= TOAST MESSAGES =================
  function showToast(msg, duration = 3000) {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = msg;
    toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, duration);
  }

  // ================= DEFAULT & QUICK ARRIVAL TIMES =================
  function setDefaultArrivalTime() {
    if (!inputArrivalTime) return;
    const now = new Date();
    now.setMinutes(now.getMinutes() + 25); // Default: 25 mins from now
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    inputArrivalTime.value = `${hours}:${mins}`;
  }

  function addMinutesToInput(minsToAdd) {
    if (!inputArrivalTime) return;
    let baseDate = new Date();
    if (inputArrivalTime.value) {
      const parts = inputArrivalTime.value.split(':');
      if (parts.length === 2) {
        baseDate.setHours(parseInt(parts[0], 10));
        baseDate.setMinutes(parseInt(parts[1], 10));
      }
    }
    baseDate.setMinutes(baseDate.getMinutes() + minsToAdd);
    const hours = String(baseDate.getHours()).padStart(2, '0');
    const mins = String(baseDate.getMinutes()).padStart(2, '0');
    inputArrivalTime.value = `${hours}:${mins}`;
    showToast(`Added ${minsToAdd} minutes to arrival time.`);
  }

  // ================= FORM HANDLING & VALIDATION =================
  function handleFormSubmit(e) {
    e.preventDefault();
    hideFormError();

    const start = inputStart.value.trim();
    const destination = inputDestination.value.trim();
    const arrivalTime = inputArrivalTime.value;
    const trustedName = inputTrustedName.value.trim();
    const trustedContact = inputTrustedContact.value.trim();
    const shareLocation = inputShareLocation.checked;

    // Clear, simple validation
    if (!start) {
      showFormError('Please write where you are starting.');
      inputStart.focus();
      return;
    }
    if (!destination) {
      showFormError('Please write where you are going.');
      inputDestination.focus();
      return;
    }
    if (!arrivalTime) {
      showFormError('Please choose what time you expect to arrive.');
      inputArrivalTime.focus();
      return;
    }
    if (!trustedName) {
      showFormError('Please write the name of your trusted person.');
      inputTrustedName.focus();
      return;
    }
    if (!trustedContact) {
      showFormError('Please enter a phone number or email for your trusted person.');
      inputTrustedContact.focus();
      return;
    }

    // Calculate arrival timestamp
    const arrivalTimestamp = calculateTimestampFromTimeString(arrivalTime);

    // Save pending trip for review
    pendingTripData = {
      start,
      destination,
      arrivalTime,
      arrivalTimestamp,
      trustedName,
      trustedContact,
      shareLocation,
      startedAt: Date.now()
    };

    renderReviewView(pendingTripData);
    showView('review');
  }

  function showFormError(msg) {
    if (!formErrorAlert || !formErrorText) return;
    formErrorText.textContent = msg;
    formErrorAlert.classList.remove('hidden');
  }

  function hideFormError() {
    if (formErrorAlert) formErrorAlert.classList.add('hidden');
  }

  function calculateTimestampFromTimeString(timeStr) {
    const parts = timeStr.split(':');
    const now = new Date();
    const arrivalDate = new Date();
    arrivalDate.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0, 0);

    // If arrival time is earlier than now, assume it's next day (e.g. past midnight)
    if (arrivalDate.getTime() < now.getTime() - 1000 * 60 * 30) {
      arrivalDate.setDate(arrivalDate.getDate() + 1);
    }
    return arrivalDate.getTime();
  }

  function formatTimeDisplay(timeStr) {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    if (parts.length !== 2) return timeStr;
    let hour = parseInt(parts[0], 10);
    const minute = parts[1];
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${hour}:${minute} ${ampm}`;
  }

  // ================= REVIEW VIEW =================
  function renderReviewView(data) {
    if (!data) return;
    if (reviewStart) reviewStart.textContent = data.start;
    if (reviewDestination) reviewDestination.textContent = data.destination;
    if (reviewTime) reviewTime.textContent = formatTimeDisplay(data.arrivalTime);
    if (reviewPerson) reviewPerson.textContent = data.trustedName;
    if (reviewContact) reviewContact.textContent = data.trustedContact;
    if (reviewLocation) {
      reviewLocation.textContent = data.shareLocation ? 'ON' : 'OFF';
      reviewLocation.style.color = data.shareLocation ? 'var(--teal-light)' : 'var(--text-muted)';
    }
  }

  function startConfirmedTrip() {
    if (!pendingTripData) return;
    activeTrip = { ...pendingTripData };
    saveTripToStorage(activeTrip);
    renderActiveTripView();
    showView('active');
    showToast('Trip started! Stored safely on your phone.');
  }

  // ================= ACTIVE TRIP VIEW =================
  function renderActiveTripView() {
    if (!activeTrip) return;

    if (activeDestText) activeDestText.textContent = activeTrip.destination;
    if (activeTrustedText) {
      activeTrustedText.textContent = `${activeTrip.trustedName} (${activeTrip.trustedContact})`;
    }
    if (activeLocationText) {
      activeLocationText.textContent = activeTrip.shareLocation ? 'ON' : 'OFF';
      activeLocationText.style.color = activeTrip.shareLocation ? 'var(--teal-light)' : 'var(--text-muted)';
    }
    if (toggleLocBtnText) {
      toggleLocBtnText.textContent = activeTrip.shareLocation ? 'Stop Sharing Location' : 'Turn Location Sharing On';
    }

    if (activeArrivalTime) {
      activeArrivalTime.textContent = formatTimeDisplay(activeTrip.arrivalTime);
    }

    // Update bottom nav label to "Active Trip"
    if (navTripLabel) navTripLabel.textContent = 'Active Trip';

    // Update Contact buttons in Need Help view with trusted person info
    updateHelpViewWithTrustedPerson();

    // Prepare SMS Link
    updateSmsLinks();

    // Start live countdown
    startTimer();
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    updateCountdownDisplay();
    timerInterval = setInterval(updateCountdownDisplay, 1000);
  }

  function updateCountdownDisplay() {
    if (!activeTrip || !activeCountdown) return;

    const now = Date.now();
    const diffMs = activeTrip.arrivalTimestamp - now;
    const diffMins = Math.round(diffMs / 60000);

    if (diffMins > 1) {
      activeCountdown.textContent = `Arriving in about ${diffMins} minutes`;
      activeCountdown.style.color = 'var(--teal-light)';
    } else if (diffMins === 1) {
      activeCountdown.textContent = 'Arriving in 1 minute';
      activeCountdown.style.color = 'var(--teal-light)';
    } else if (diffMins === 0) {
      activeCountdown.textContent = 'Arriving right now!';
      activeCountdown.style.color = 'var(--amber-warning)';
    } else {
      const overdue = Math.abs(diffMins);
      activeCountdown.textContent = `Expected time was ${overdue} min ago`;
      activeCountdown.style.color = '#fca5a5';
    }
  }

  function extendTripTime(minutesToAdd) {
    if (!activeTrip) return;
    activeTrip.arrivalTimestamp += minutesToAdd * 60 * 1000;

    const newDate = new Date(activeTrip.arrivalTimestamp);
    const hours = String(newDate.getHours()).padStart(2, '0');
    const mins = String(newDate.getMinutes()).padStart(2, '0');
    activeTrip.arrivalTime = `${hours}:${mins}`;

    saveTripToStorage(activeTrip);
    renderActiveTripView();
    showToast(`Added ${minutesToAdd} more minutes.`);
  }

  function toggleLocationSharing() {
    if (!activeTrip) return;
    activeTrip.shareLocation = !activeTrip.shareLocation;
    saveTripToStorage(activeTrip);
    renderActiveTripView();
    showToast(activeTrip.shareLocation ? 'Location sharing is now ON.' : 'Location sharing is now OFF.');
  }

  function endActiveTrip(silent = false) {
    if (timerInterval) clearInterval(timerInterval);
    activeTrip = null;
    clearTripFromStorage();

    if (navTripLabel) navTripLabel.textContent = 'Plan Trip';
    if (activeTripBar) activeTripBar.classList.add('hidden');

    if (!silent) {
      showToast('Trip ended safely.');
      showView('home');
    }
  }

  // Pre-fill phone messaging app link
  function updateSmsLinks() {
    if (!activeTrip) return;
    const contact = activeTrip.trustedContact || '';
    const cleanNumber = contact.replace(/[^0-9+]/g, '');

    const message = encodeURIComponent(
      `Hi ${activeTrip.trustedName}, I'm using Safer Nights. I'm on my way to ${activeTrip.destination}. Expecting to arrive by ${formatTimeDisplay(activeTrip.arrivalTime)}.`
    );

    const safeMessage = encodeURIComponent(
      `Hi ${activeTrip.trustedName}, I have arrived safely at ${activeTrip.destination}! (Sent via Safer Nights)`
    );

    if (sendRealSmsLink) {
      sendRealSmsLink.href = cleanNumber ? `sms:${cleanNumber}?body=${message}` : `sms:?body=${message}`;
    }

    if (modalSmsBtn) {
      modalSmsBtn.href = cleanNumber ? `sms:${cleanNumber}?body=${safeMessage}` : `sms:?body=${safeMessage}`;
    }
  }

  // ================= NEED HELP VIEW =================
  function setupEmergencyNumbers() {
    const savedNum = localStorage.getItem(STORAGE_KEY_EMERGENCY) || '[LOCAL EMERGENCY NUMBER]';
    setEmergencyNumber(savedNum);

    if (emergencySelect) {
      emergencySelect.value = savedNum;
      emergencySelect.addEventListener('change', (e) => {
        const val = e.target.value;
        setEmergencyNumber(val);
        localStorage.setItem(STORAGE_KEY_EMERGENCY, val);
        showToast(`Emergency number set to ${val}`);
      });
    }
  }

  function setEmergencyNumber(num) {
    if (currentEmergencyNumber) currentEmergencyNumber.textContent = num;
    if (callEmergencyBtn) {
      callEmergencyBtn.href = num === '[LOCAL EMERGENCY NUMBER]' ? 'tel:' : `tel:${num}`;
    }
    if (callEmergencyBtnText) {
      callEmergencyBtnText.textContent = `Call ${num}`;
    }
  }

  function updateHelpViewWithTrustedPerson() {
    const name = activeTrip ? activeTrip.trustedName : 'Trusted Person';
    const contact = activeTrip ? activeTrip.trustedContact : 'Not set yet';

    if (helpTrustedName) helpTrustedName.textContent = name;
    if (helpTrustedContact) helpTrustedContact.textContent = contact;

    const cleanNum = contact.replace(/[^0-9+]/g, '');
    if (helpCallTrustedBtn) {
      helpCallTrustedBtn.href = cleanNum ? `tel:${cleanNum}` : '#';
    }
    if (helpTextTrustedBtn) {
      const msg = encodeURIComponent(`Hi ${name}, I am reaching out through Safer Nights. Please check on me.`);
      helpTextTrustedBtn.href = cleanNum ? `sms:${cleanNum}?body=${msg}` : `sms:?body=${msg}`;
    }
  }

  // ================= STORAGE HELPERS =================
  function saveTripToStorage(trip) {
    try {
      localStorage.setItem(STORAGE_KEY_TRIP, JSON.stringify(trip));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }

  function loadStoredTrip() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TRIP);
      if (raw) {
        activeTrip = JSON.parse(raw);
        if (activeTrip && activeTrip.destination) {
          renderActiveTripView();
          updateActiveTripBarVisibility('home');
        }
      }
    } catch (e) {
      console.warn('Failed to parse stored trip:', e);
    }
  }

  function clearTripFromStorage() {
    try {
      localStorage.removeItem(STORAGE_KEY_TRIP);
    } catch (e) {
      console.warn('Failed to clear storage:', e);
    }
  }

  // ================= SAMPLE DEMO TRIP =================
  function loadSampleTripData() {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 25);
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');

    inputStart.value = 'University Library';
    inputDestination.value = 'Home (Maple Street)';
    inputArrivalTime.value = `${hours}:${mins}`;
    inputTrustedName.value = 'Sarah (Roommate)';
    inputTrustedContact.value = '555-0199';
    inputShareLocation.checked = true;

    hideFormError();
    showToast('Sample trip details filled!');
  }

  function startSampleDemoTripDirectly() {
    loadSampleTripData();
    showView('plan');
    showToast('Review sample trip or tap "Review Trip" to proceed.', 3500);
  }

  // ================= READ ALOUD (WEB SPEECH API) =================
  function toggleSpeech() {
    if (!('speechSynthesis' in window)) {
      showToast('Read aloud is not supported on this browser.');
      return;
    }

    if (isSpeechSpeaking) {
      stopSpeaking();
    } else {
      startSpeaking();
    }
  }

  function startSpeaking() {
    const activeViewElement = document.querySelector('.page-view.active');
    if (!activeViewElement) return;

    // Extract human-readable text
    const textToSpeak = activeViewElement.innerText || activeViewElement.textContent;
    if (!textToSpeak) return;

    window.speechSynthesis.cancel(); // Cancel any prior utterances

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 0.95; // Gentle, clear speed for limited reading skills
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      isSpeechSpeaking = true;
      if (speakPageBtn) {
        speakPageBtn.classList.add('speaking');
        const textSpan = speakPageBtn.querySelector('.btn-text');
        if (textSpan) textSpan.textContent = 'Stop Reading';
      }
      showToast('Reading page out loud...');
    };

    utterance.onend = () => {
      stopSpeaking();
    };

    utterance.onerror = () => {
      stopSpeaking();
    };

    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeechSpeaking = false;
    if (speakPageBtn) {
      speakPageBtn.classList.remove('speaking');
      const textSpan = speakPageBtn.querySelector('.btn-text');
      if (textSpan) textSpan.textContent = 'Read Aloud';
    }
  }

  // ================= EVENT LISTENERS =================
  function setupEventListeners() {
    // Brand header logo -> Home
    if (navBtns.brand) {
      navBtns.brand.addEventListener('click', () => showView('home'));
    }

    // Global "Need Help?" button in header
    if (navBtns.globalHelp) {
      navBtns.globalHelp.addEventListener('click', () => showView('help'));
    }

    // Top Active Trip bar view button
    if (barViewTripBtn) {
      barViewTripBtn.addEventListener('click', () => showView('active'));
    }

    // Bottom Navigation buttons
    if (navBtns.home) navBtns.home.addEventListener('click', () => showView('home'));
    if (navBtns.plan) {
      navBtns.plan.addEventListener('click', () => {
        if (activeTrip) {
          showView('active');
        } else {
          showView('plan');
        }
      });
    }
    if (navBtns.tips) navBtns.tips.addEventListener('click', () => showView('tips'));
    if (navBtns.privacy) navBtns.privacy.addEventListener('click', () => showView('privacy'));
    if (navBtns.help) navBtns.help.addEventListener('click', () => showView('help'));

    // Home buttons
    const homePlanBtn = document.getElementById('home-plan-btn');
    if (homePlanBtn) {
      homePlanBtn.addEventListener('click', () => {
        if (activeTrip) {
          showView('active');
        } else {
          showView('plan');
        }
      });
    }

    const homeHelpBtn = document.getElementById('home-help-btn');
    if (homeHelpBtn) {
      homeHelpBtn.addEventListener('click', () => showView('help'));
    }

    const homeDemoTripBtn = document.getElementById('home-demo-trip-btn');
    if (homeDemoTripBtn) {
      homeDemoTripBtn.addEventListener('click', startSampleDemoTripDirectly);
    }

    // Plan form back button
    const planBackBtn = document.getElementById('plan-back-btn');
    if (planBackBtn) {
      planBackBtn.addEventListener('click', () => showView('home'));
    }

    // Quick time chips
    const chipBtns = document.querySelectorAll('.chip-btn');
    chipBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.getAttribute('data-add-mins'), 10);
        addMinutesToInput(mins);
      });
    });

    // Form submit
    if (tripForm) {
      tripForm.addEventListener('submit', handleFormSubmit);
    }

    // Fill sample button
    if (fillSampleBtn) {
      fillSampleBtn.addEventListener('click', loadSampleTripData);
    }

    // Review buttons
    if (startTripConfirmedBtn) {
      startTripConfirmedBtn.addEventListener('click', startConfirmedTrip);
    }

    if (reviewChangeBtn) {
      reviewChangeBtn.addEventListener('click', () => showView('plan'));
    }

    if (reviewBackBtn) {
      reviewBackBtn.addEventListener('click', () => showView('plan'));
    }

    // Active Trip buttons
    if (actionSafeBtn) {
      actionSafeBtn.addEventListener('click', () => {
        if (safeModal) safeModal.classList.remove('hidden');
      });
    }

    if (actionMoreTimeBtn) {
      actionMoreTimeBtn.addEventListener('click', () => extendTripTime(15));
    }

    const pillBtns = document.querySelectorAll('.pill-btn');
    pillBtns.forEach((pill) => {
      pill.addEventListener('click', () => {
        const mins = parseInt(pill.getAttribute('data-add'), 10);
        extendTripTime(mins);
      });
    });

    if (actionToggleLocationBtn) {
      actionToggleLocationBtn.addEventListener('click', toggleLocationSharing);
    }

    if (actionEndTripBtn) {
      actionEndTripBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to end this trip?')) {
          endActiveTrip();
        }
      });
    }

    // Safe Modal buttons
    if (modalEndSafeTripBtn) {
      modalEndSafeTripBtn.addEventListener('click', () => {
        if (safeModal) safeModal.classList.add('hidden');
        endActiveTrip();
      });
    }

    // Close modal on backdrop click
    if (safeModal) {
      safeModal.addEventListener('click', (e) => {
        if (e.target === safeModal) {
          safeModal.classList.add('hidden');
        }
      });
    }

    // Need Help back button
    const helpBackBtn = document.getElementById('help-back-btn');
    if (helpBackBtn) {
      helpBackBtn.addEventListener('click', () => {
        if (activeTrip) {
          showView('active');
        } else {
          showView('home');
        }
      });
    }

    if (helpGotoTipsBtn) {
      helpGotoTipsBtn.addEventListener('click', () => showView('tips'));
    }

    // Tips buttons
    const tipsBackBtn = document.getElementById('tips-back-btn');
    if (tipsBackBtn) {
      tipsBackBtn.addEventListener('click', () => showView('home'));
    }

    if (tipsNeedHelpBtn) {
      tipsNeedHelpBtn.addEventListener('click', () => showView('help'));
    }

    // Privacy buttons
    const privacyBackBtn = document.getElementById('privacy-back-btn');
    if (privacyBackBtn) {
      privacyBackBtn.addEventListener('click', () => showView('home'));
    }

    const clearLocalDataBtn = document.getElementById('clear-local-data-btn');
    if (clearLocalDataBtn) {
      clearLocalDataBtn.addEventListener('click', () => {
        if (confirm('Delete all stored trip data from this device?')) {
          endActiveTrip(true);
          localStorage.clear();
          showToast('All stored data deleted from this device.');
          showView('home');
        }
      });
    }

    // Speech Read Aloud button
    if (speakPageBtn) {
      speakPageBtn.addEventListener('click', toggleSpeech);
    }

    // Geolocation permission preview (optional)
    if (inputShareLocation) {
      inputShareLocation.addEventListener('change', () => {
        if (inputShareLocation.checked) {
          if (locationStatusBadge) locationStatusBadge.classList.remove('hidden');
          if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
              () => {},
              () => {},
              { timeout: 5000 }
            );
          }
        } else {
          if (locationStatusBadge) locationStatusBadge.classList.add('hidden');
        }
      });
    }
  }

  // Run initial boot
  init();

})();
