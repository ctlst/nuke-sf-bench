# Mistral 5 Nano on Strata · Extended city comparison

[Compare ten pairs of screenshots](https://ctlst.github.io/nuke-sf-bench/living-compare/) · [Play Living City](https://ctlst.github.io/nuke-sf-bench/living-city/) · [Play Living Atlas](https://ctlst.github.io/nuke-sf-bench/living-atlas/) · [Gallery](https://ctlst.github.io/nuke-sf-bench/#living-city)

Both agents used the same extended San Francisco research prompt, two starting images, Mistral 5 Nano 95B-A7B MXFP4, patched Strata, High reasoning effort, a 524,288-token context window and one RTX 3090 limited to 220 W. The [standard Nano benchmark](../nano.md) uses a different prompt and context.

| OMP · Living City | DeepSeek Harness · Living Atlas |
| --- | --- |
| [![Living City from above](omp/overview.png)](https://ctlst.github.io/nuke-sf-bench/living-city/) | [![Living Atlas from above](deepseek/overview.png)](https://ctlst.github.io/nuke-sf-bench/living-atlas/) |
| [OMP run report](../living-city/README.md) | [DeepSeek run report](../living-atlas/README.md) |

[Opening](https://ctlst.github.io/nuke-sf-bench/living-compare/#opening) · [Downtown](https://ctlst.github.io/nuke-sf-bench/living-compare/#downtown) · [Waterfront](https://ctlst.github.io/nuke-sf-bench/living-compare/#waterfront) · [Golden Gate](https://ctlst.github.io/nuke-sf-bench/living-compare/#golden-gate) · [Twin Peaks](https://ctlst.github.io/nuke-sf-bench/living-compare/#twin-peaks) · [Evening](https://ctlst.github.io/nuke-sf-bench/living-compare/#evening) · [Night](https://ctlst.github.io/nuke-sf-bench/living-compare/#night) · [Effect](https://ctlst.github.io/nuke-sf-bench/living-compare/#effect) · [Reset](https://ctlst.github.io/nuke-sf-bench/living-compare/#reset) · [Mobile](https://ctlst.github.io/nuke-sf-bench/living-compare/#mobile)

**DeepSeek finished 50 min 19 s earlier** and generated about 38% fewer tokens. Server decode rates were within 3% of each other. Living Atlas has a clearer daytime skyline, more convincing hills and more vehicles. Living City has easier-to-read landmark labels, a more visible street grid and stronger night lighting. These are visual judgments from one pair of builds. Each screenshot uses that game's own camera and the opening views use different times of day.

## Measurements

| Measurement | OMP 18.10.3 | DeepSeek Harness 0.2.2rc2 |
| --- | ---: | ---: |
| Time to final answer | 1h 58m 07s | 1h 07m 48s |
| Completed streams / attempts | 441 / 441 | 312 / 314 |
| Output tokens | 228,445 | 140,990 |
| Peak input tokens | 445,522 | 304,621 |
| Server decode tokens/s | 65.77 | 67.55 |
| Output tokens/s over total time | 32.23 | 34.66 |
| Distinct image inputs | 101 | 42 |
| Attempts with both references | 431 / 441 | 314 / 314 |
| Tool errors / results | 19 / 563 | 4 / 365 |
| Building footprints | 176,216 | 171,682 |
| Street records | 17,178 | 17,176 |
| Road vehicles | 240 | 689 |
| Additional transit | 4 cable cars | 18 vehicles |
| Boats / planes | 6 / 5 | 24 / 7 |
| Moving vehicles in total | 255 | 738 |
| Short opening sample, fps | 60.15 | 59.68 |

## Traffic checks

Chrome with Metal on an M4 Pro recorded 601 consecutive frames per build over ten seconds. The test tracked the main road vehicle meshes by index. Separate transit meshes were excluded. Both games passed checks for movement, pause, resume, seven viewpoints, time, weather, zoom and automatic restoration after the fictional effect.

| Traffic measurement | Living City | Living Atlas |
| --- | ---: | ---: |
| Single-frame jumps over 10 m | 692 of 144,000 steps | 0 of 413,400 steps |
| Vehicles with at least one jump | 165 of 240 | 0 of 689 |
| Largest single step | 426.2 m | 3.6 m |
| Centers inside building outlines | 8 of 24,240 | 5,609 of 69,589 |
| 2D overlap rate | 0.033% | 8.06% |
| Boat routes crossing land | 5 of 6 | 4 of 6 |

The movement test used ten meters per world unit in Living City and one meter in Living Atlas. The footprint check sampled every sixth frame against each game's own 2D polygons. It ignores vehicle size and elevation and cannot establish a 3D collision rate. Living City sometimes jumps between roads. Living Atlas can cut across a block when it connects two roads, and its Bay Bridge stops offshore.

The boat test sampled 2,000 equally spaced points per path against the respective game's terrain. Terrain resolution and coverage differ. Living Atlas assigns four boats to each route.

## Method and retries

The shared prompt asked the agents to look at real maps and photos, build a geographically recognizable city with independent traffic and weather, then inspect and improve the result in Chrome. Both received the same [city reference](../inputs/reference-1.webp) and [meme reference](../inputs/reference-2.webp). The harnesses used fresh directories, sessions and profiles. Their system prompts, tools, history management, research and stopping decisions differed.

Both first requests reused zero cached text tokens and two image embeddings from vision checks. OMP compacted its history after request 431 and its final ten calls omitted the original images. For DeepSeek, the proxy restored both original images on attempts 199 through 314 after the harness offloaded older images.

DeepSeek attempts 199 and 200 disconnected before the harness received any response body. Attempt 201 succeeded with the same SDK input. Both harnesses advanced the seed on every request attempt, including the two retries. Elapsed time includes all 11 min 40 s from the first attempt to the recovered answer. Token counts, cache statistics and reported inference timings use completed streams. The two interrupted connections returned no inference timings. Both harnesses exited normally.

The comparison measures these particular builds. It cannot isolate quantization effects or establish a general harness ranking.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [Living City credits](../living-city/SOURCES.md) and [Living Atlas credits](../living-atlas/SOURCES.md) for DataSF, terrain providers and software licenses.
