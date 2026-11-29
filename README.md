# Territory live scoreboard

Your Mac publishes the current standings, wars, alliances and recent events every two minutes. Friends can open the link on a phone or computer. They can follow the game without signing in or installing Territory.

## Set up your GitHub site once

1. Create a **public repository** on GitHub. A dedicated repository such as `territory-scoreboard` keeps this separate from your other projects. Leave **Issues** enabled in the repository settings.
2. Unzip the site download. Upload **index.html**, **spectator.js** and **style.css** to the top level of the repository on the `main` branch. You can also include the supplied empty `.nojekyll` file. Commit the files.
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**. Save. Once GitHub shows **Visit site**, open it and copy the website address. You should see “Live game stats”. Use the Pages address ending in your repository name, such as `https://your-name.github.io/territory-scoreboard/`. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. In your GitHub account, create a **fine-grained personal access token**. Choose the owner of the repository, set an expiry date and select **Only select repositories**. Select only the scoreboard repository. Under **Repository permissions**, set **Issues** to **Read and write**. Leave other permissions at their defaults. Copy the token for the Mac app. [Create a fine-grained token](https://github.com/settings/personal-access-tokens/new)

## Share a game

1. Start a game or load a save in the Mac app. Click **Share Stats** in the game controls, or choose **Game → Share Live Stats…**.
2. Enter your Pages address, confirm the repository and paste your token into the secure field. Start sharing. The app publishes the first summary and gives you a link to copy.
3. Send that **whole link** to your friends, including the part after the `#`. The plain Pages address opens the welcome screen. The game link opens the scoreboard.
4. Return to **Share Stats** to copy the link again or stop sharing. Starting another map or loading a save ends the old share. Start sharing again to invite friends to that world.

## What gets shared

The scoreboard shows the map name and size, generation, team rankings by land, tech levels, tanks, missile and warhead stocks, wars, alliances and recent major events. The timestamp tells viewers how old the information is. The Mac publishes every two minutes while sharing is on, and an open spectator page checks every two minutes. Those clocks run independently, so a change can take nearly four minutes to reach a viewer. A sleeping or disconnected Mac can resume posting when it wakes or reconnects. After quitting the app, start a new share for your next session.

Each shared session uses one issue in your public repository. The app encrypts the summary before sending it to GitHub and updates that issue in place. The issue number and update times are public. Anyone with the **complete spectator link** can read and forward the scoreboard. Only enter your GitHub token into the Mac app. Friends never need it. Treat the full link as an invitation, and host the page in a repository you control.

**Stop Sharing** stops future updates. With a connection, the app also closes the issue and replaces the current summary with an end notice. If the Mac loses its connection first, viewers see the last update grow stale. Information that someone already viewed or copied can persist.

## If something looks wrong

- **The site shows a welcome screen.** Open the complete game link copied from the Mac app.
- **GitHub Pages shows a 404.** Check that `index.html` is at the top level of the published branch. Wait for the first Pages deployment to finish and use the address shown in **Settings → Pages**.
- **The Mac cannot share.** Check that the repository is public, Issues are enabled, and the token is unexpired and has **Issues → Read and write** for that repository. An organisation may also require an administrator to approve the token.
- **The scoreboard falls behind.** Check the last-update time and the sharing panel on the Mac. GitHub can temporarily limit requests, particularly when many viewers use one network. The viewer waits and retries automatically.
