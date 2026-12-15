# try.rozka.work

Hosted demos for [rozka.work](https://rozka.work/). Static site on GitHub Pages.

| Path | What |
|---|---|
| `/` | Redirects to https://rozka.work/ |
| `/loyalty/` | Rozka Repeat try-it demo |
| anything else | Redirects to https://rozka.work/ (via `404.html`) |

## Update the loyalty demo
Source lives in `rozka_product_video/kit/try` (its README documents the demo). Copy it in, then push:

```sh
rsync -a --delete --exclude README.md --exclude .DS_Store ../wesee/rozka_product_video/kit/try/ loyalty/
git add -A && git commit -m "Update loyalty demo" && git push
```

## Add another demo
Make a new folder (e.g. `/menu/`) with its own `index.html` and relative asset paths.
