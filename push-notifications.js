(() => {
  "use strict";
  const FUNCTION_URL = "https://fmwkjiuvablbsyxvawgz.supabase.co/functions/v1/faceapp-push-dispatch";
  let currentUser = null;
  let refreshGeneration = 0;

  function setHint(message, isError = false) {
    const hint = document.getElementById("faceappPushHint");
    if (hint) {
      hint.textContent = message || "";
      hint.style.color = isError ? "#c62828" : "";
    }
  }

  function setButton(enabled, label) {
    const button = document.getElementById("faceappPushToggle");
    if (!button) return;
    button.dataset.enabled = enabled ? "true" : "false";
    button.textContent = label || (enabled ? "Disable push notifications" : "Enable push notifications");
    button.disabled = false;
  }

  function base64UrlToBytes(value) {
    const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const raw = atob(padded);
    return Uint8Array.from(raw, character => character.charCodeAt(0));
  }

  function bytesToBase64Url(value) {
    return btoa(String.fromCharCode(...new Uint8Array(value)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  async function getPublicKey() {
    const response = await fetch(FUNCTION_URL, { method: "GET", cache: "no-store" });
    if (!response.ok) throw new Error("FaceApp could not load its push notification settings.");
    const result = await response.json();
    if (!result.publicKey) throw new Error("The push notification public key is not configured.");
    return result.publicKey;
  }

  async function getRegistration() {
    if (!("serviceWorker" in navigator)) throw new Error("This browser does not support service workers.");
    return navigator.serviceWorker.ready;
  }

  async function refreshSettings() {
    const generation = ++refreshGeneration;
    const button = document.getElementById("faceappPushToggle");
    if (!button) return;
    if (!currentUser) {
      setButton(false, "Sign in to manage notifications");
      button.disabled = true;
      return;
    }
    if (!("Notification" in window) || !("PushManager" in window)) {
      setButton(false, "Push notifications unavailable");
      button.disabled = true;
      setHint("Use an installed or supported browser to receive push notifications.", true);
      return;
    }
    try {
      const registration = await getRegistration();
      const subscription = await registration.pushManager.getSubscription();
      let enabled = false;
      if (subscription) {
        const { data, error } = await db.from("push_subscriptions")
          .select("enabled").eq("user_id", currentUser.id)
          .eq("endpoint", subscription.endpoint).maybeSingle();
        if (error) throw error;
        enabled = !!data?.enabled;
      }
      if (generation !== refreshGeneration || !document.getElementById("faceappPushToggle")) return;
      setButton(enabled);
      if (Notification.permission === "denied") setHint("Notifications are blocked in your browser settings. Allow them there before enabling FaceApp alerts.", true);
      else setHint(enabled ? "Push notifications are enabled on this device." : "Notifications are currently off on this device.");
    } catch (error) {
      setButton(false, "Set up push notifications");
      setHint(error.message || "Could not check notification settings.", true);
    }
  }

  async function enablePush(button) {
    if (!currentUser) throw new Error("Sign in to enable notifications.");
    if (!("Notification" in window) || !("PushManager" in window)) throw new Error("This browser does not support web push notifications.");
    if (!window.isSecureContext) throw new Error("Push notifications require a secure HTTPS connection.");
    button.disabled = true;
    button.textContent = "Requesting permission…";
    let permission = Notification.permission;
    if (permission !== "granted") permission = await Notification.requestPermission();
    if (permission !== "granted") throw new Error(permission === "denied" ? "Permission was denied. Enable notifications in your browser settings." : "Notification permission was not granted.");
    const registration = await getRegistration();
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      button.textContent = "Connecting this device…";
      const publicKey = await getPublicKey();
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(publicKey)
      });
    }
    const json = subscription.toJSON();
    if (!json.keys?.p256dh || !json.keys?.auth) throw new Error("The browser returned an incomplete push subscription.");
    const { error } = await db.from("push_subscriptions").upsert({
      user_id: currentUser.id,
      endpoint: subscription.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
      expiration_time: subscription.expirationTime ? new Date(subscription.expirationTime).toISOString() : null,
      enabled: true,
      categories: { messages: true, calls: true, friends: true, stories: true, communities: true, account: true, interactions: true },
      updated_at: new Date().toISOString()
    }, { onConflict: "endpoint" });
    if (error) throw error;
    setButton(true);
    setHint("Push notifications are enabled on this device.");
  }

  async function disablePush(button) {
    button.disabled = true;
    button.textContent = "Turning notifications off…";
    const registration = await getRegistration();
    const subscription = await registration.pushManager.getSubscription();
    if (subscription && currentUser) {
      const { error } = await db.from("push_subscriptions")
        .update({ enabled: false, updated_at: new Date().toISOString() })
        .eq("user_id", currentUser.id).eq("endpoint", subscription.endpoint);
      if (error) throw error;
      await subscription.unsubscribe();
    }
    setButton(false);
    setHint("Push notifications are off on this device.");
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("#faceappPushToggle");
    if (!button || button.disabled) return;
    setHint("");
    try {
      if (button.dataset.enabled === "true") await disablePush(button);
      else await enablePush(button);
    } catch (error) {
      setHint(error.message || "Could not update push notifications.", true);
      button.disabled = false;
      await refreshSettings();
    }
  });

  window.faceappRefreshPushSettings = refreshSettings;
  db.auth.getSession().then(({ data }) => {
    currentUser = data?.session?.user || null;
    refreshSettings();
  }).catch(error => console.warn("FaceApp push settings could not initialize:", error));
  db.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    refreshSettings();
  });
})();
