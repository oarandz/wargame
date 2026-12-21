# Territory live scoreboard

Your Mac publishes a report on the world and its countries every 60 seconds. Friends can open the link on a phone or computer and explore the report without signing in or installing Territory.

## Update an existing scoreboard

Replace **index.html**, **spectator.js**, **style.css**, **network-plot.js** and **network-plot.css** in the GitHub folder you already publish. Commit the changes and wait for Pages to finish deploying. Your current repository settings and GitHub token work with the expanded report.

If a game is open in the previous Mac version, save it before quitting. Reopen Territory, resume the save and start sharing again. Send the new link to your friends. Older app versions can still supply standings to the updated site. The expanded country reports come from Territory 1.54 or later.

## Set up your GitHub site once

1. Create a **public repository** on GitHub. A dedicated repository such as `territory-scoreboard` keeps this separate from your other projects. Leave **Issues** enabled in the repository settings.
2. Unzip the site download. Upload the HTML file and both pairs of JavaScript and CSS files to the top level of the repository on the `main` branch. You can also include the supplied empty `.nojekyll` file. Commit the files.
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**. Save. Once GitHub shows **Visit site**, open it and copy the website address. You should see “Live game stats”. Use the Pages address ending in your repository name, such as `https://your-name.github.io/territory-scoreboard/`. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. In your GitHub account, create a **fine-grained personal access token**. Choose the owner of the repository, set an expiry date and select **Only select repositories**. Select only the scoreboard repository. Under **Repository permissions**, set **Issues** to **Read and write**. Leave other permissions at their defaults. Copy the token for the Mac app. [Create a fine-grained token](https://github.com/settings/personal-access-tokens/new)

## Share a game

1. Start a game or load a save in the Mac app. Click **Share Stats** in the game controls, or choose **Game → Share Live Stats…**.
2. Enter your Pages address, confirm the repository and paste your token into the secure field. Start sharing. The app publishes the first summary and gives you a link to copy.
3. Send that **whole link** to your friends, including the part after the `#`. The plain Pages address opens the welcome screen. The game link opens the scoreboard.
4. Return to **Share Stats** to copy the link again or stop sharing. Starting another map or loading a save ends the old share. Start sharing again to invite friends to that world.

## Resume after a crash

Open your latest save on the same Mac and select **Share Stats → Start sharing** with the same GitHub account, repository and Pages address. The Mac checks the previous scoreboard before reusing its link. Sharing requires this explicit step. If the saved game is behind, viewers keep the last published report until the simulation catches up.

This works for links started in Territory 1.78 or later when the Mac saved a recovery record in Keychain. The recovery record contains the read key and issue details. Remembering a GitHub publishing token is a separate choice. **Stop sharing**, leaving the world and quitting normally retire the current link. Start sharing again to create a new one.

Saved games keep the boards and the chart samples recorded up to the save. Events after the most recent save may play out differently. Older saves can supply some chart data even if they have no cabinet history.

## What gets shared

- **Overview** ranks the countries by land and shows their tech levels, tanks and missile stocks. After two observations of the same game, **Since Gen** highlights changes such as a new alliance, the largest land gain or loss, and growth in military stocks. These are net changes between the two generations.
- **Countries** lets you choose a team and read about its war personality, battle doctrine, national character and current priority. **Political influence** shows who governs, when they took power and how much influence each faction holds. **Global reputation** rates six traits independently. A country can be a reliable partner to allies and a warmonger towards others. The panel also shows the government's reported intentions. Open the economy, society, forces and research sections to see the details behind its position in the standings.
- **Trends** compares countries over the recorded generations. Choose a measure and countries, then open the table for exact values. Production counts completed factory equipment batches. Locked or unavailable stocks leave a gap in the graph.
- **Diplomacy** shows the highest anger scores first. Filter by the country feeling the anger or choose a score to compare both sides. A reading of 70/100 towards a neighbour can coexist with a reading of 0/100 in the other direction. Each side lists up to eight recent incidents, including the generation, who was responsible, how close they came and the actual change in anger. Anger falls by one point per 32 generations without a new incident. Select **Earlier incidents** for more history, or **Read their messages** to follow the conversation. Territory 1.81 or later shares current scores. Earlier hosts can show occasional dated reports. A dash means a reading was unavailable.
- **How each side sees the other** in Diplomacy compares fear, respect, trust and economic dependency as separate scores out of 100. The first country in each heading holds that view of the second. The short description summarises the scores. Plans and up to four dated grievances come from the simulation. Use **Government** to see that country's politics and reputation. These details and the new country panels require a report from Territory 1.82 or later. Large reports can omit some text and lower-priority contacts. Anyone with the full spectator link can see the plans and grievances included in the report.
- **Relationship network** in Diplomacy shows the shared diplomatic score. Each dot is a surviving country. Use the three line filters to show alliances, wars and other known contacts. Select a country, then a connection, to see the pair’s current standing, its last reported change and the available history. Scores of −4 and below indicate war. Scores of +4 and above indicate an alliance. Territory 1.59.1 includes the full current network, even in large games. Older reports show the connections they contain. The lists below the graphs include details such as objectives and aid between partners.
- **Boards** shows each country's cabinet journal and diplomatic messages, including records from eliminated countries. The journal shows plans and decisions newest first. Messages read from top to bottom. Select another country under **With** to filter an exchange, then use **Swap** to see it from the other side. Cabinet notes are separate from diplomatic exchanges. Everyone with the spectator link can read both. Turn on **Governments → AI governments** in Territory 1.78 or later for individual personalities, negotiations, and cabinet statements. With governments off, new boards report actual national priorities and diplomatic events. Earlier games cannot recreate exchanges they never recorded.
- **Activity** lets you browse recent game events by generation. Switch views or choose another country at any time. Each spectator controls their own view.

If an archive is available, **Load earlier records** brings older entries into the boards. Use **Earlier messages** or **Earlier decisions** inside a board to expand the visible list. The viewer keeps previously loaded entries in memory until you reload, open another link or the session ends.

The timestamp tells viewers how old the information is. The Mac publishes about once a minute while sharing is on. An open spectator page also checks about once a minute, so a change can take roughly two minutes to appear when the two clocks are out of step. GitHub shares an allowance of 60 anonymous reads per hour across each public IP address. Several friends on the same Wi-Fi may see slower refreshes. The page spaces out its checks when the allowance is low. [GitHub’s rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

Especially crowded games may show a shorter report to stay within GitHub’s size limit. The page indicates when that happens. A sleeping or disconnected Mac can resume posting when it wakes or reconnects. After quitting the app, start a new share for your next session.

Each shared session uses one issue in your public repository. The app encrypts the summary before sending it to GitHub and updates that issue in place. For long games, the app posts older records as encrypted comments on the same issue. The issue number, timestamps and comment count are public. The viewer retrieves older pages only when you request them. Large backlogs can take multiple updates to appear. Especially long campaigns may reach the report or archive limit. Anyone with the **complete spectator link** can read and forward the scoreboard. Only enter your GitHub token into the Mac app. Friends never need it. Treat the full link as an invitation, and host the page in a repository you control.

**Stop Sharing** stops future updates. With a connection, the app also closes the issue and replaces the current summary with an end notice. If the Mac loses its connection first, viewers see the last update grow stale. Older encrypted comments may remain on GitHub. The end notice removes the active archive link. Information that someone already viewed or copied can persist.

## If something looks wrong

- **The site shows a welcome screen.** Open the complete game link copied from the Mac app.
- **GitHub Pages shows a 404.** Check that `index.html` is at the top level of the published branch. Wait for the first Pages deployment to finish and use the address shown in **Settings → Pages**.
- **The Mac cannot share.** Check that the repository is public, Issues are enabled, and the token is unexpired and has **Issues → Read and write** for that repository. An organisation may also require an administrator to approve the token.
- **The scoreboard falls behind.** Check the last-update time and the sharing panel on the Mac. GitHub can temporarily limit requests, particularly when many viewers use one network. The viewer waits and retries automatically.
