@AGENTS.md

## Code map (graphify)

Before searching or reading files to find your way around, read `graphify-out/GRAPH_REPORT.md`: core functions, clusters and the files they live in.
For a specific question, `pip install graphifyy`, then `graphify query "<question>"` or `graphify explain "<symbol>"`. They read `graphify-out/graph.json` locally, no API key.
After changing code, refresh the map with `graphify update . && graphify cluster-only . --no-label --no-viz` and commit `graphify-out/GRAPH_REPORT.md` and `graphify-out/graph.json`.
