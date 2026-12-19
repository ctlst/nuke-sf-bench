# San Francisco — Living City

[Play Living City](https://ctlst.github.io/nuke-sf-bench/living-city/) · [Compare with Living Atlas](https://ctlst.github.io/nuke-sf-bench/living-compare/) · [Gallery](https://ctlst.github.io/nuke-sf-bench/#living-city) · [Data, photographs and licenses](SOURCES.md) · [Standard Nano runs](../nano.md)

Mistral 5 Nano built this city in **1 h 58 min 7 s** on December 18, 2026. OMP had a 524,288-token context and an expanded brief to research San Francisco and make a geographically recognizable, moving city. The [standard benchmark](../nano.md) used a different prompt and a smaller window. This experiment is listed separately.

[![The city, bay and Golden Gate from above](../screenshots/living-city.png)](https://ctlst.github.io/nuke-sf-bench/living-city/)

Drag to orbit, scroll to zoom and right-drag to pan. Try **Downtown** with the **Night** lighting preset, or **Ferry Building** to see the waterfront. Use a browser with hardware acceleration.

## What OMP used

The brief included the [miniature city](../inputs/reference-1.webp) and [meme](../inputs/reference-2.webp), links to public data and photos, and a request to look at maps, simulate traffic and test the game in Chrome. OMP inspected four aerial photos, a map tile and a map it plotted from geographic data. It processed 176,216 building footprints and 17,178 road records. The renderer simplifies distant buildings and replaces some footprints with landmarks. The hills are approximate, and parts of the waterfront look blocky.

[DataSF](SOURCES.md) provided the city streets, building footprints and detailed shoreline. The regional terrain uses coastline data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The game simulates traffic locally.

## Run measurements

| Setting or measurement | Result |
| --- | ---: |
| Model | Mistral 5 Nano 95B-A7B MXFP4 |
| Harness and engine | OMP 18.10.3 on patched Strata |
| Hardware | One RTX 3090 at 220 W |
| Reasoning effort | High |
| OMP context window | 524,288 tokens |
| Largest prompt | 445,522 tokens |
| Output | 228,445 tokens |
| Prompt processing | 2,603.03 s |
| Decode time | 3,466.50 s |
| Server decode rate | 65.77 tokens/s |
| Whole-task output rate | 32.23 tokens/s |
| Completed model streams | 441 / 441 |
| Tool results | 563, including 19 recoverable errors |

OMP started with a fresh project, profile and session. The first request reused zero text tokens and two image embeddings from a vision check. Requests used distinct seeds. Both original images were present through request 431. OMP then automatically compacted the history from 446,046 to 43,790 tokens. The final ten requests continued without the two opening images. OMP exited normally.

## Browser checks and limitations

Chrome on an M4 Pro rendered about **60 fps** over a 2.53-second sample of the 1440 × 900 opening view. A separate software-only test measured 0.43 fps and timed out waiting for the full reset. With GPU acceleration, all seven viewpoints, zoom, lighting changes, fog, pause, resume and the optional bench effect worked. The city and camera reset automatically.

- All 240 road vehicles, six boats, five aircraft and four cable cars moved. Vehicle positions held during pause and changed again on resume.
- Five of the six boat routes cross land according to the game's terrain mask. The check sampled 2,000 points per route. Boats can disappear into the terrain.
- One of 480 sampled vehicle centers fell within a building footprint in plan view. The two-frame test did not measure 3D collisions.

The [extended comparison](../living-compare/README.md) adds a 601-frame traffic check for both games. It found that 165 of 240 road vehicles in Living City jumped more than ten meters in one frame at least once. The two-frame footprint test above does not capture jumps between roads.

This directory contains the playable production build. The Pages copy uses relative asset and map URLs and shows data attribution. The simulation code and route behavior are preserved.
