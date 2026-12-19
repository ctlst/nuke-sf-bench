# Sources and credits

The simulation loads [bundled data](data/) from this site. OMP inspected photos and map tiles during development. The public build contains the generated scene and processed geographic data. It makes no requests to external map or photo services.

The [terrain grid](data/terrain.json) incorporates coastline data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The [footprints](data/buildings.json), [streets](data/roads.json) and detailed city shoreline come from DataSF.

## Geographic data used in the build

- **SF Shoreline and Islands** — City and County of San Francisco, Open Data Commons Public Domain Dedication and License (PDDL). The map page is `rgcx-5tix`; the underlying geometry is dataset `txuc-3kzm`. Used for the detailed mainland and island shoreline mask.
  - https://data.sf.gov/Geographic-Locations-and-Boundaries/SF-Shoreline-and-Islands/rgcx-5tix/about
  - https://data.sf.gov/resource/txuc-3kzm.geojson
  - License: http://opendatacommons.org/licenses/pddl/1.0/
- **Streets – Active and Retired** (`3psu-pn9h`) — City and County of San Francisco, PDDL. Used for street geometry, names, and traffic-network inputs.
  - https://data.sf.gov/resource/3psu-pn9h.geojson
  - https://data.sf.gov/api/views/3psu-pn9h
- **Building Footprints** (`ynuv-fyni`) — City and County of San Francisco, PDDL. All 177,023 features were downloaded in four pages and preprocessed into 176,216 usable polygons after small-footprint filtering.
  - https://data.sf.gov/resource/ynuv-fyni.geojson
  - https://data.sf.gov/api/views/ynuv-fyni
- **OpenStreetMap coastline ways** — © OpenStreetMap contributors, ODbL. A small bbox query returned 262 ways / 16,652 points. These are used as barriers in the regional water flood-fill; the detailed SF mask is refined with the official shoreline above.
  - Query endpoint: https://overpass.private.coffee/api/interpreter
  - Query: `[out:json];way["natural"="coastline"](37.6,-122.6,37.95,-122.2);out geom;`
  - License: https://www.openstreetmap.org/copyright
- **OpenStreetMap map tile** — © OpenStreetMap contributors, ODbL. Inspected at zoom 12 for street and neighborhood reference; no tile is shipped.
  - https://tile.openstreetmap.org/12/655/1583.png
- **Natural Earth 10m land** — public domain. Used as an initial regional reference and cross-check; the final regional mask uses the OSM coastline flood-fill instead.
  - https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_land.geojson
  - https://www.naturalearthdata.com/about/terms-of-use/
- **OSM San Francisco administrative relation 111968** — © OpenStreetMap contributors, ODbL. Inspected through Nominatim to understand city limits; its water-containing administrative polygon was not used as land.
  - https://nominatim.openstreetmap.org/search?q=San%20Francisco%2C%20California&format=json&polygon_geojson=1&limit=1

## Photographic references inspected

- **San Francisco Aerial Shot.jpg** — Shpowell, CC BY-SA 4.0. Peninsula, Golden Gate, Bay Bridge, and I-280 composition reference.
  - https://commons.wikimedia.org/wiki/File:San_Francisco_Aerial_Shot.jpg
  - License: https://creativecommons.org/licenses/by-sa/4.0/
- **San Francisco Bay aerial view.jpg** — Robert Campbell, CC BY-SA 3.0 / GFDL. Golden Gate, Alcatraz, central bay, and East Bay reference.
  - https://commons.wikimedia.org/wiki/File:San_Francisco_Bay_aerial_view.jpg
  - License: https://creativecommons.org/licenses/by-sa/3.0/
- **San Francisco Downtown Aerial, August 2025.jpg** — Spicypepper999, CC0. Downtown massing and waterfront reference.
  - https://commons.wikimedia.org/wiki/File:San_Francisco_Downtown_Aerial,_August_2025.jpg
  - License: https://creativecommons.org/publicdomain/zero/1.0/
- **17-san-francisco-presidio-golden-gate-park.jpg** — Alfred Twu (Firstcultural), CC0. Presidio, Golden Gate Park, and western-neighborhood reference.
  - https://commons.wikimedia.org/wiki/File:17-san-francisco-presidio-golden-gate-park.jpg
  - License: https://creativecommons.org/publicdomain/zero/1.0/
- **San Francisco** — Wikipedia geography/neighborhood context, inspected for landmarks and terrain context.
  - https://en.wikipedia.org/wiki/San_Francisco

## Original work and software

The Three.js scene, shaders, terrain treatment, landmark models, vehicles, interface, and fictional bench effect were created for this run. The [license texts](licenses/) cover Three.js (MIT), earcut (ISC), point-in-polygon (MIT) and Vite (MIT).
