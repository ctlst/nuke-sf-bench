# San Francisco — Living Atlas

[Play Living Atlas](https://ctlst.github.io/nuke-sf-bench/living-atlas/) · [Compare with OMP](https://ctlst.github.io/nuke-sf-bench/living-compare/) · [Run measurements](../living-compare/README.md) · [Data sources and credits](SOURCES.md)

DeepSeek Harness ran Mistral 5 Nano on patched Strata with **524,288 tokens** of context. It researched San Francisco, built a Three.js city and iterated on screenshots in a browser. It finished in **1 h 07 min 48 s**. The experiment used the same expanded brief and two starting images as [Living City](../living-city/README.md). The [standard benchmark](../nano.md) uses a shorter prompt.

[![Living Atlas opening view with the San Francisco skyline and the bay](../screenshots/living-atlas.png)](https://ctlst.github.io/nuke-sf-bench/living-atlas/)

Use hardware acceleration. Drag to orbit, right-drag to pan and scroll or pinch to zoom. Try **Downtown** at noon, then move the time slider to 22:00. **Bay Area** shows the regional terrain. **Reset view** restores the opening camera and cancels the optional fictional effect.

## What the agent built

The scene uses 171,682 building footprints, 17,176 street records, a 768 × 768 regional elevation grid and a 512 × 512 local grid. It includes the Golden Gate, Bay Bridge, downtown towers, parks and piers. The terrain comes from elevation tiles. The buildings and vehicles use simplified geometry.

The agent examined reference photographs, consulted maps, downloaded public geographic data, and checked screenshots of multiple viewpoints. The game loads its data from this site. The public copy uses relative file paths and visible attribution. The simulation, including its route behavior, is unchanged.

## Run and validation

| Measurement | Result |
| --- | ---: |
| Model | Mistral 5 Nano 95B-A7B MXFP4 |
| Harness | DeepSeek Harness 0.2.2rc2 |
| Inference | Patched Strata · one RTX 3090 at 220 W |
| Reasoning effort | High |
| Peak input | 304,621 tokens |
| Output in completed streams | 140,990 tokens |
| Server decode rate | 67.55 tokens/s |
| Output per second of elapsed time | 34.66 tokens/s |
| Completed streams | 312 of 314 attempts |
| Attempts with both original images | 314 of 314 |
| Tool results | 365, including four recoverable errors |

The run started with a fresh directory, profile and session. The vision preflight left two image embeddings cached. The first timed request reused zero text tokens. The proxy restored the two opening references after the harness offloaded older images. Two connections closed before any response body reached the harness. The same input succeeded on the third attempt. The elapsed time includes the full retry interval. See the [method and timing caveats](../living-compare/README.md#method-and-retries).

## Browser checks and limitations

Chrome on an M4 Pro rendered about 60 fps in a short 1440 × 900 opening sample. All 689 cars, 18 transit vehicles, 24 boats and seven aircraft moved, stopped on pause and resumed. The seven viewpoint controls, zoom, fog, time slider, fictional effect and automatic rebuild worked. The controls fit a 390 × 844 viewport but take up a substantial part of the display.

The San Francisco end of the Bay Bridge stops over water. Four of the six boat routes cross land on this terrain. In a separate ten-second test, 8.06% of sampled car centers fell inside a 2D building footprint. The [comparison](../living-compare/README.md#traffic-checks) explains the measurements and their limitations.
