# Mistral 5 Nano with vision

[Compare OMP and DeepSeek Harness side by side](https://ctlst.github.io/nuke-sf-bench/nano-compare/) · [All benchmarks](https://ctlst.github.io/nuke-sf-bench/#benchmarks)

**Extended experiment** · [Compare ten views and timings](https://ctlst.github.io/nuke-sf-bench/living-compare/) · [Play Living City with OMP](https://ctlst.github.io/nuke-sf-bench/living-city/) · [Play Living Atlas with DeepSeek Harness](https://ctlst.github.io/nuke-sf-bench/living-atlas/) · [Read the comparison report](living-compare/README.md). These two runs used the same custom research brief and a 524,288-token window. The following results cover the standard prompt.

## OMP and DeepSeek Harness on patched Strata

**OMP finished 54.4 seconds earlier.** Nano decoded at nearly the same speed in both runs. DeepSeek Harness spent 46.9 seconds more outside model requests, including time on tools. Each harness built one game from the same [prompt](inputs/prompt.txt), [city reference](inputs/reference-1.webp) and [meme](inputs/reference-2.webp). The games and tool choices differed, so the timing gap describes just these two builds.

| [Play OMP](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) | [Play DeepSeek Harness](https://ctlst.github.io/nuke-sf-bench/deepseek-nano-strata/) |
| --- | --- |
| [![OMP city with piers and a street grid](nano-compare/omp/preview.png)](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) | [![DeepSeek city with labeled landmarks and a suspension bridge](nano-compare/deepseek/preview.png)](https://ctlst.github.io/nuke-sf-bench/deepseek-nano-strata/) |
| Choose a target or toggle traffic and clouds. | Pause and resume the city or play the falling-figure meme. |

[Opening](https://ctlst.github.io/nuke-sf-bench/nano-compare/#opening) · [Zoom](https://ctlst.github.io/nuke-sf-bench/nano-compare/#zoom) · [Impact](https://ctlst.github.io/nuke-sf-bench/nano-compare/#impact) · [Plume](https://ctlst.github.io/nuke-sf-bench/nano-compare/#plume) · [Reset](https://ctlst.github.io/nuke-sf-bench/nano-compare/#reset)

| Measurement | OMP 18.10.3 | DeepSeek Harness 0.2.2rc2 |
| --- | ---: | ---: |
| Time to final answer | 15m 31.3s | 16m 25.7s |
| Outside model requests | 28.91 s | 75.77 s |
| Opening prompt with both images | 32.86 s | 35.84 s |
| Total prompt processing | 100.70 s | 114.11 s |
| Server decode time | 798.55 s | 778.17 s |
| Server decode, tokens/s | 71.79 | 72.30 |
| Active generation, tokens/s | 71.83 | 73.67 |
| Whole task, tokens/s | 61.59 | 57.13 |
| Generated tokens | 57,361 | 56,314 |
| Uncached input tokens | 31,124 | 37,654 |
| Reused input | 98.39% | 99.00% |
| Largest prompt | 88,012 | 93,377 |
| Full previous sequence reused | 29 of 29 | 51 of 51 |
| Image cache hits | 113 of 121 | 400 of 410 |
| Model calls | 30 | 52 |
| Tool results / errors | 41 / 1 | 77 / 1 |
| Context compactions | 0 | 0 |

Both runs used the same patched Strata binary, Nano 95B-A7B MXFP4 MoE weights, BF16 GPU vision projector, high reasoning effort, a single 196,608-token context and one RTX 3090 at 220 W. Each started with an empty project and cold caches. DeepSeek Harness kept the images in its history. The OMP adapter restored previously seen images that the client dropped. The separate vision and tool checks ran before timing.

All 52 DeepSeek requests completed successfully. The model recovered from one failed edit. OMP recovered from a browser tool error. Time outside requests includes tool execution and harness work. Active generation uses the first streamed token as its starting point, which can be affected by buffering. Server decode uses Strata’s own counters.

**Chrome checks at 1080 × 720.** DeepSeek animated 28 road vehicles, seven boats, three planes and five clouds. Two more boats stayed docked. Pause stopped the movement and resume restarted it. The action hid 81 scene objects. **Bring SF Back** restored the original scene. OMP animated 18 cars, six boats, three planes and nine clouds. The selected impact took the building counter from 77 to 57 and reset restored 77. Both games passed zoom and reset checks with no browser exceptions or console errors. Both simplify the geography. The DeepSeek caption covers much of the plume, and a zoom control overlaps the stats panel at this size.

## OMP on llama.cpp and patched Strata

On December 17, 2026 (Pacific time), OMP built two Three.js games from the same [prompt](inputs/prompt.txt), [city reference](inputs/reference-1.webp) and [meme](inputs/reference-2.webp). **Patched Strata finished in 15m 31s and llama.cpp in 46m 16s.** Prompt processing accounted for 20m 22s of the 30m 44s difference.

| [llama.cpp](https://ctlst.github.io/nuke-sf-bench/omp-nano-llama/) | [Patched Strata](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) |
| --- | --- |
| [![Dense downtown and two bridges](screenshots/omp-nano-llama.png)](https://ctlst.github.io/nuke-sf-bench/omp-nano-llama/) | [![Isometric city, waterfront piers and traffic controls](screenshots/omp-nano-strata.png)](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) |

### Results

| Measurement | llama.cpp | Patched Strata |
| --- | ---: | ---: |
| Time to final answer | 46m 15.6s | 15m 31.3s |
| Opening prompt with both images | 91.33 s | 32.86 s |
| Total prompt processing | 1,322.46 s | 100.70 s |
| Input tokens across all calls | 2,058,266 | 1,931,282 |
| Uncached input tokens | 295,029 | 31,124 |
| Reused input | 85.67% | 98.39% |
| Largest prompt | 93,163 | 88,012 |
| Generated tokens | 63,188 | 57,361 |
| Active generation, tokens/s | 44.76 | 71.83 |
| Server decode, tokens/s | 44.76 | 71.79 |
| Whole task, tokens/s | 22.77 | 61.59 |
| Median time to first token | 2.42 s | 1.91 s |
| Model calls | 31 | 30 |
| Tool results / errors | 54 / 3 | 41 / 1 |
| Context compactions | 0 | 0 |

These were independent game builds. The 2.98× difference in elapsed time includes the agent’s tool choices, 9.2% fewer generated tokens on Strata, different prompt templates, image handling and server settings. A controlled engine comparison would require replaying identical requests.

Timing runs from the initial user message to the final assistant response, including tool execution and retries. Active generation excludes the first token and the time spent waiting for it on each call. Server decode uses the backend’s own counters. Whole-task throughput includes all generated tokens and all elapsed time. Each backend counted its own prompt tokens.

### Setup and findings

Both used NemoChonk Nano 95B-A7B Preview, the same two `MXFP4_MOE` GGUF shards and BF16 projector, OMP 18.10.3 at high effort, a single RTX 3090 24 GB limited to 220 W and an i9-12900KS. Each run started with an empty project, a cold prompt cache, a 196,608-token context per sequence and no speculative decoding or extra output cap.

- **llama.cpp** used `14e7c7ad`, three slots, FP16 KV and CPU image encoding. OMP kept the five newest images. When older images disappeared, three late requests reported zero cached tokens and took 1,058 seconds of prompt processing combined.
- **Patched Strata** used [`726e5053`](https://github.com/RubenTorney/Strata/commit/726e505378b8517a3ac7bd6ebe18269fdfa2ab6b) with local changes, one slot, BF16 KV, 14 CPU threads and 256-token prompt chunks. Strata ran text inference. A local adapter used llama.cpp’s libmtmd for GPU image projection and kept projected rows in a 512 MiB cache. The engine temporarily stored experts in unused KV space.
- **Image history mattered.** A benchmark adapter on the Strata run restored previously seen images only when the preceding conversation otherwise matched. All 29 follow-ups reused the full preceding sequence. The image cache served 113 of 121 references across eight distinct images. The first two images took 5.09 seconds to encode. The game run never needed a recurrent checkpoint rollback.
- **Separate cache check.** Editing a short suffix of an 8,567-token prompt let Strata restore an earlier recurrent state and reuse 8,438 tokens. Processing the remaining 129 tokens took 0.25 seconds. A clean pass took 13.53 seconds and returned the same answer. This check is excluded from the game times.

### Independent browser checks

Both builds rendered in WebGL, responded to camera input, showed moving vehicles and clouds, registered an impact and reset successfully. Neither produced a browser exception or console error during these checks. Both maps use simplified geography.

| Check | llama.cpp | Patched Strata |
| --- | --- | --- |
| Moving cars / boats / planes / clouds | 24 / 9 / 5 / 17 | 18 / 6 / 3 / 9 |
| Impact and reset | Detonations 00 → 01 → 00 | Buildings 77 → 57 → 77 |
| Additional controls | Pause and resume | Traffic and cloud visibility |

The published games use the generated production bundles with relative asset URLs for GitHub Pages. Screenshot labels appear only in the gallery images. [Three.js license for OMP](three-LICENSE.txt) · [Three.js license for DeepSeek Harness](deepseek-nano-strata/three-LICENSE.txt)
