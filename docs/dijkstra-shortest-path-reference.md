# Dijkstra's Shortest-Path — Reference Note

Source: https://www.freecodecamp.org/news/understanding-dijkstra-s-algorithm/
Source read: full — HTTP 200
Date: 2026-07-21
Disposition: Note only (reference)
Relevance: driving-route optimization (portable algorithmic foundation)

## The algorithm, language-agnostic (the portable part)

Single-source shortest path on a weighted graph with **non-negative** edge weights.

1. `dist[source] = 0`; every other node `= ∞`. Push `(0, source)` into a min-heap (priority queue keyed on tentative distance).
2. Pop the node with the smallest tentative distance. If it's already been finalized, discard and pop again.
3. **Relax** each neighbor `v` of the popped node `u`: if `dist[u] + weight(u,v) < dist[v]`, set `dist[v] = dist[u] + weight(u,v)`, record `prev[v] = u`, and push `(dist[v], v)`.
4. Repeat until the heap is empty (all-destinations) or the target is popped (single-destination early exit).
5. **Reconstruct the path** by walking `prev[]` backward from target to source and reversing.

Why it works / what to remember:
- **Greedy + optimal substructure:** the first time a node is popped, its distance is final — never revisited. That's the whole trick.
- **Non-negative weights are required.** A negative edge breaks the "popped = final" guarantee; that case wants Bellman-Ford, not Dijkstra.
- **`prev[]` is the important half for a route app** — it's what turns "shortest cost" into the actual ordered sequence of stops. The cost alone is useless if you can't hand someone the route.
- Complexity with a binary heap: `O((V + E) log V)`.

The freeCodeCamp article implements exactly this in Python (adjacency list + min-heap + backtracking). Read it for the walkthrough; the five steps above are what's portable to TypeScript or anything else.

## Why kept for Route Tracker
Route Tracker plans visits to physical business locations, so shortest-path is the foundational primitive. Port the five steps, not the Python.

## Boundary (so future-me doesn't over-reach)
- **Dijkstra ≠ the whole problem.** Visiting N locations in the best *order* is TSP / vehicle-routing. Dijkstra gives pairwise/one-to-all costs; choosing the visit order is a separate, harder step that sits on top.
- **Real driving distances need a road-network graph.** Straight-line or hand-built graphs mislead — for production, pull the distance matrix from a routing engine (OSRM, Google/Mapbox Directions) and let Dijkstra/TSP run over *that*.

## Score: 6.7 (reference-grade — understand it, don't copy code)
