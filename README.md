# SanthoshKJagadish.github.io

Source for my personal site: **[santhoshkjagadish.github.io](https://santhoshkjagadish.github.io/)**

Notes and experiments on data and AI: I build an idea, measure how it behaves, and write up what it means for enterprise platforms.

## How it's built

- [Jekyll](https://jekyllrb.com/) on GitHub Pages, with custom layouts (no theme)
- Plain CSS with light and dark modes, and a little vanilla JavaScript
- Posts are Markdown files in `_posts/`, and topic tags are grouped in `_data/tags.yml`

## Structure

| Path | What it holds |
|---|---|
| `_layouts/` | Page templates: home, about, post, default |
| `_includes/` | The blog reader and site scripts |
| `_pages/` | About and Blog pages |
| `_posts/` | Blog posts |
| `assets/css/site.css` | The stylesheet |

## Run locally

```bash
gem install bundler jekyll
bundle init && bundle add github-pages --group jekyll_plugins
bundle exec jekyll serve
```

Then open http://localhost:4000.
