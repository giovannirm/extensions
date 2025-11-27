"use strict";

const SPECIAL_SCHEMES = /^(chrome|brave|edge|about|chrome-extension|devtools):/i;

const getTab = (tabId) => new Promise((resolve, reject) => {
  chrome.tabs.get(tabId, (tab) => {
    const err = chrome.runtime.lastError;
    if (err) return reject(err);
    resolve(tab);
  });
});

const duplicateTab = (tabId) => new Promise((resolve, reject) => {
  chrome.tabs.duplicate(tabId, (tab) => {
    const err = chrome.runtime.lastError;
    if (err) return reject(err);
    resolve(tab);
  });
});

const removeTab = (tabId) => new Promise((resolve) => {
  chrome.tabs.remove(tabId, () => resolve(true));
});

chrome.runtime.onMessage.addListener(async (msg, sender) => {
  if (msg?.type !== "DUPLICATE_NOW") return;

  const tabId = sender?.tab?.id;
  if (tabId == null) return;

  try {
    const tab = await getTab(tabId);
    if (!tab || SPECIAL_SCHEMES.test(tab.url || "")) return;

    const dup = await duplicateTab(tabId);
    await removeTab(tabId);

    // opcional: enfocar la nueva
    if (dup?.id != null) {
      chrome.tabs.update(dup.id, { active: true });
    }
  } catch (e) {
    // Silenciamos
  }
});
