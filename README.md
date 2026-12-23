# Territory live scoreboard

Open the **whole spectator link** from your host on a phone or computer. Keep everything after the `#`. That part lets your browser open the encrypted report. You can follow the game without signing in or installing Territory. The scoreboard is read-only.

Try the [fictional sample match](https://oarandz.github.io/wargame/#sample) to explore the views. Its data is included with the site. To watch your own match, open the shared link directly or paste it into the spectator link field.

- **Overview** lets you change the ranking, find a country in a large game and jump from an active front to the two countries’ relationship. Select a team to open its full report.
- **Countries** shows each government's personality, ruling faction, reputation and priorities, plus its economy, research and armed forces.
- **Trends** compares countries over time. Open the table for exact figures.
- **Diplomacy** maps alliances and wars. Select two countries to compare their anger, grievances, trust, respect, fear and reliance on trade. Each side can see things differently.
- **Boards** shows diplomatic messages and cabinet journals. Choose a country and a conversation partner, then select **Swap** to switch sides. **Load earlier records** retrieves older pages when available.
- **Activity** lists world events by in-game date. The calendar begins on 1 January, Year 0 and advances ten days per simulation step. Report freshness uses real time.

## Updates and privacy

GitHub Pages hosts this viewer. New rooms use Supabase for encrypted game reports. The Mac normally publishes every ten seconds while the game advances. The page checks every ten seconds while visible, so a new event can take about twenty seconds to appear. When nothing has changed, only the report version needs to come back. A paused game updates less often. Older GitHub Issues links still open and use their previous, slower refresh schedule.

Anyone with the full link can read the shared information, including cabinet plans and private exchanges. Share it only with intended spectators. The browser keeps the decryption keys locally. The read service receives a room ID, page number and report version. Viewers cannot send commands to the game.

## For the host

Open a game in Territory on your Mac and choose **Share Stats → Start sharing**. Copy the complete link and send it to your friends. You can copy it again from the same panel. **Stop sharing** removes the room when the Mac can reach the service. It cannot erase copies that viewers already have.

After a crash, load the latest save on the same Mac and start sharing again. Territory checks for a matching recovery record in Keychain. If the save is behind, the last published report can remain visible while the game catches up. Rooms expire after 30 days without updates.

If you see the welcome screen, reopen the complete link. If a room is unavailable, ask the host for a current link. A temporary connection failure keeps the most recent report visible and the page retries automatically.

The page is configured for the Territory host. To run a separate service, follow the database and publisher setup guide included with the Mac project. Keep publisher credentials out of the website.
