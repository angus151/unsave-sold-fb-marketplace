chrome.action.onClicked.addListener(async (tab) => {
  try {
    if (!tab.id || !tab.url) return;

    const allowed = /^https:\/\/www\.facebook\.com\/saved\/?/i.test(tab.url);
    if (!allowed) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => alert('Open the Facebook Saved page first:\nhttps://www.facebook.com/saved/?referrer=SAVE_DASHBOARD_NAVIGATION_PANEL')
      });
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: false },
      files: ["content.js"]
    });
  } catch (e) {
    console.error(e);
  }
});
