# FB Saved – Unsave Sold Items

A Chrome extension that, when activated on your **Facebook Saved** page, automatically finds items marked as “Sold” and unsaves them.

---

## Features

- **Automatic Sold detection** – Scans the current Saved items list for cards containing the word “Sold”.
- **Menu navigation** – Opens the **More** menu and clicks the **Unsave / Remove from Saved** option.
- **Progress overlay** – Displays a small control at the bottom-right of the page.
- **Stop anytime** – Press `Esc` or click the **Stop** button in the overlay to halt the process.
- **Auto-scroll** – Scrolls to load more items until no more “Sold” items are found.

---

## Installation

1. **Download or clone** this repository to your local machine.

2. Open Chrome and go to:

   ```
   chrome://extensions
   ```

3. Enable **Developer mode** (toggle in the top right).

4. Click **Load unpacked** and select the folder containing:
   - `manifest.json`
   - `background.js`
   - `content.js`

5. The extension will now appear in your Chrome extensions list.  
   Pin it to your toolbar for quick access.

---

## Usage

1. Go to your Facebook **Saved** page:

   ```
   https://www.facebook.com/saved/?referrer=SAVE_DASHBOARD_NAVIGATION_PANEL
   ```

2. Click the extension’s icon in your toolbar.

3. The overlay will appear at the bottom-right with progress updates.

4. The extension will:
   - Scan for “Sold” items.
   - Open the **More** menu for each.
   - Click **Unsave**.
   - Scroll down to load more items until all are processed.

---

## Stopping the Task

You can stop the task at any time by:

- Pressing the **Esc** key, or
- Clicking the **Stop** button in the bottom-right overlay.

The extension will finish the current item and then halt.

---

## Notes

- Facebook’s DOM changes frequently. If the extension stops working, the selectors may need to be updated.
- This extension only works on the **Saved** page and only on the desktop version of Facebook.
- It is designed for personal use and is not affiliated with Facebook.

---

## Files

- **`manifest.json`** – Declares permissions and extension configuration (Manifest V3).
- **`background.js`** – Listens for the extension icon click and injects the script.
- **`content.js`** – Contains the main logic for finding and unsaving “Sold” items.

---

## License

This project is provided as-is for personal use. Use at your own risk.
