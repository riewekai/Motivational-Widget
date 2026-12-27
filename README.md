# Motivational-Widget

An iPhone Home Screen widget with Bible verses and motivational lines, controlled from a terminal or a web browser.

| File | What it is |
| --- | --- |
| `control.json` | The settings and messages. The widget reads this file from the `main` branch. |
| `motiv` | The terminal command. |
| `index.html` | The web page with the same controls. |
| `widget/` | The source of the widget, which runs in the Claude app (iOS 26.4 or later). |

This repository is public, so anyone can read the messages and settings. Only people with write access can change them.

## Terminal

Needs Git (signed in to GitHub) and Python 3.

```sh
git clone https://github.com/riewekai/Motivational-Widget.git
cd Motivational-Widget
./motiv status
```

| Command | What it does |
| --- | --- |
| `./motiv status` | Show the current settings |
| `./motiv list` | List the messages with their ids |
| `./motiv every 4h` | Change the message every 4 hours (15m to 7d) |
| `./motiv show bible` | Show only `bible`, only `motivation`, or `mixed` |
| `./motiv add bible "Rejoice evermore." --title "1 Thessalonians 5:16"` | Add a message, which waits for approval |
| `./motiv approve 25` | Let the widget show message 25 |
| `./motiv hide 25` | Keep it off the widget |
| `./motiv remove 25` | Delete it |
| `./motiv off` / `./motiv on` | Pause or resume the widget |

Each change is committed and pushed to GitHub.

## Web page

1. In the repository on GitHub, open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", `main` and `/ (root)`, and save.
2. After a minute or two, open <https://riewekai.github.io/Motivational-Widget/>.
3. To save changes, the page needs a fine-grained GitHub token for this repository only, with the permission "Contents: Read and write". The page explains where to make one. Never commit the token.

## When changes show

The widget asks for new settings about every 30 minutes, but iOS decides the exact time. GitHub can also serve the old file for about 5 minutes. The refresh button on the medium and larger sizes loads at once.

Bible verses are from the King James Version. The motivational lines were written for this widget.
