# Living Atlas credits

[Play Living Atlas](https://ctlst.github.io/nuke-sf-bench/living-atlas/) · [Run details](README.md) · [Compare both cities](https://ctlst.github.io/nuke-sf-bench/living-compare/)

The game uses original procedural geometry and bundled geographic data. The reference photographs below informed the design. They are absent from the runtime files. No external map service is needed to play.

## Maps and terrain

- The City and County of San Francisco provided [street centerlines](https://data.sf.gov/resource/3psu-pn9h.geojson) and [building footprints](https://data.sf.gov/resource/ynuv-fyni.geojson). The game simplifies these records into [streets](data/streets.json) and [buildings](data/buildings.json). The [street metadata](https://data.sf.gov/api/views/3psu-pn9h) and [building metadata](https://data.sf.gov/api/views/ynuv-fyni) list the [Open Data Commons Public Domain Dedication and License](https://opendatacommons.org/licenses/pddl/1-0/).
- [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) provided elevation samples from zooms 12 and 14 in Terrarium format. The game bundles a [regional grid](data/terrain.json) and a [local grid](data/terrain-local.json). Credit goes to the U.S. Geological Survey for 3DEP, GMTED2010 and SRTM, and to the U.S. National Oceanic and Atmospheric Administration for ETOPO1. See [Mapzen terrain source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) supplied public domain [land outlines](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_land.geojson) for regional reference.
- The agent used Nominatim to check bridge coordinates. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

## Software

[Three.js](licenses/three-LICENSE) supplies the 3D renderer, including polygon triangulation with [Earcut](licenses/earcut-LICENSE). [Vite](licenses/vite-LICENSE.md) produced the browser bundle.

## Reference photographs viewed

These images informed composition, architecture, terrain, and landmarks. They are not redistributed as runtime assets.

- **San Francisco Aerial Shot.jpg**, Shpowell, CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:San_Francisco_Aerial_Shot.jpg
- **Aerial view of downtown San Francisco, the Bay Bridge, Treasure Island, and Oakland.jpg**, Dllu, CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:Aerial_view_of_downtown_San_Francisco,_the_Bay_Bridge,_Treasure_Island,_and_Oakland.jpg
- **Pano of Golden Gate Bridge and San Francisco from Twin Peaks 1 1.jpg**, Brocken Inaglory, CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:Pano_of_Golden_Gate_Bridge_and_San_Francisco_from_Twin_Peaks_1_1.jpg
- **GoldenGateBridge-001.jpg**, Rich Niewiroski Jr., CC BY 2.5. https://commons.wikimedia.org/wiki/File:GoldenGateBridge-001.jpg
- **San Francisco Bay, Golden Gate Bridge and Marin Headlands at sunset.jpg**, Brocken Inaglory, CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:San_Francisco_Bay,_Golden_Gate_Bridge_and_Marin_Headlands_at_sunset.jpg
- **Port of San Francisco, Ferry Building Clock Tower and Waterfront, 5 December, 2011.JPG**, TheConduqtor, CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Port_of_San_Francisco,_Ferry_Building_Clock_Tower_and_Waterfront,_5_December,_2011.JPG
- **The Painted Ladies and San Francisco skyline, night, March 2015 (145593201).jpg**, Viephoto Studio, CC BY 3.0. https://commons.wikimedia.org/wiki/File:The_Painted_Ladies_and_San_Francisco_skyline,_night,_March_2015_(145593201).jpg

## Reference text

- San Francisco geography and climate overview: https://en.wikipedia.org/wiki/San_Francisco
- Golden Gate Bridge specifications and coordinates: https://en.wikipedia.org/wiki/Golden_Gate_Bridge
- San Francisco–Oakland Bay Bridge specifications and coordinates: https://en.wikipedia.org/wiki/San_Francisco%E2%80%93Oakland_Bay_Bridge
