// Compatibility shim: older pages register this file at scope '/'.
// The unified worker (offline-sw.js) adds the COOP/COEP headers for games.html
// and also serves offline game copies, so both features share one registration.
importScripts('/offline-sw.js');
