# Google Isochrones API — Reference Note

Source: https://developers.google.com/maps/documentation/isochrones/overview
Also read: `/usage-and-billing` (HTTP 200), `/reference/rest` (HTTP 200)
Source read: partial — see **What could not be established** below
Date: 2026-07-28
Disposition: Note only
Relevance: driving-route domain — the *reachability* counterpart to the Dijkstra shortest-path note

## What it is

An isochrone is a **polygon of everywhere reachable from an origin within a travel-time budget**,
computed over the actual road network rather than as a radius. Google's stated use cases are delivery
service areas, commute-time filtering in real estate, and urban-planning accessibility studies.

## Why it might matter here

This repo already carries `dijkstra-shortest-path-reference.md` — the portable foundation for
*"what is the cheapest path from A to B."* Isochrones answer a **different question on the same
substrate**: *"what is the set of points reachable from A within N minutes."*

That is a one-to-many reachability question, not a point-to-point optimisation. Worth knowing the
distinction before reaching for either: if a feature is phrased as coverage, catchment, service area,
or "how far can we get," it is an isochrone problem and Dijkstra is the wrong tool to start from —
even though isochrones are themselves computed from shortest-path expansion underneath.

**No claim is made here that Route Tracker needs this.** Filed as possible interest in the approach.

## Shape

- Endpoint `https://isochrones.googleapis.com`
- One method: `POST /v1/isochrones:generate`
- **Returns a single isochrone per request** — Google's words: *"Calculates and returns a single
  isochrone for a given set of parameters."*

That last point is the operationally load-bearing one: a banded map (10/20/30 min contours) is
**N requests, not one**, which multiplies both cost and quota consumption by the number of bands.

## Status: Preview, pre-GA

Google's own wording: *"in a pre-GA Preview state. Pre-GA products and features might have limited
support, and changes to pre-GA products and features might not be compatible with other pre-GA
versions."*

Treat as **not safe to design around**. It is a candidate to spike, not a dependency to adopt.

## Cost and quota

**Free during Preview** — "no charge for API usage during Preview." Post-GA pricing, per the billing
page:

| Requests / month (global, ex-India) | Price per 1,000 |
|---|---|
| 0 – 10,000 | free |
| 10,001 – 100,000 | $3.00 |
| 100,001 – 500,000 | $2.40 |
| 500,001 – 1,000,000 | $1.80 |
| 1,000,001 – 5,000,000 | $0.90 |
| 5,000,001+ | $0.24 |

India has its own tiers (0–70,000 free, then $0.90/1k, then $0.24/1k above 5M).

**Quota: 600 requests per minute per project.** Combined with one-isochrone-per-request, a 4-band
map is 4 calls, so the effective ceiling is 150 banded maps/minute.

## What could not be established

Stated plainly because a negative finding is only as good as the search behind it. Read the overview,
the billing page, and the REST reference index. Two deeper URLs returned **HTTP 404**
(`/reference/rest/v1/TopLevel/computeIsochrones`, `/compute-isochrones`), and the reference index is
an index rather than method documentation. So the following are **unknown, not absent**:

- **Supported travel modes** (drive / walk / bicycle / transit?)
- **Maximum duration or distance** per isochrone
- **Request field names** and response polygon format
- **Caching and storage restrictions.** Google Maps Platform terms have historically restricted
  storing or caching results. **This was not verified for this API** and is the first thing to check
  before any design that persists polygons — it is the constraint most likely to kill an approach
  after it is built.

Next read if this is picked up: the discovery document at
`https://isochrones.googleapis.com/$discovery/rest?version=v1`, which contains the real schema.

## Light verdict

**Note only.** Genuinely relevant to the domain and free to try right now, but pre-GA with an
explicit no-compatibility-guarantee, and the three facts that would decide a design — travel modes,
size limits, and caching rights — are all unestablished. Revisit if a coverage/catchment feature is
actually proposed, or when it reaches GA.
