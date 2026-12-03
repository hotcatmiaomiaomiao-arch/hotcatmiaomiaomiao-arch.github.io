# Blue Window House — interactive building

The `dist/` folder is a standalone static site for the existing GitHub Pages repository.
It uses locally hosted Three.js 0.170.0 and a Draco-compressed GLB exported from the
original V8 Blender building. No remote rendering service is required.

## Visuals

The live interface uses a blue dreamcore post-processing filter (`dreamcore.js`):
cool colour grading, highlight-only bloom at two radii and subtle diffusion.
It applies to both the building scene and the project dialog without replacing
the model or its real-time shadows. The interface is in English and the intro
uses the bundled UglyHandwriting font.

The camera stays in frontal orthographic view. The GLB contains the original
building and switchback staircase geometry, consolidated into 17 render groups.
Camera-projected appearance atlases preserve Blender's procedural tile ageing,
glass treatment and contours. This export is intended for the fixed front camera,
not arbitrary orbiting around the building.

The facade and moving-part base atlases are rendered without the canopy shadow.
The original Blender canopy is exported separately as a 78 KB Draco GLB. Its
vertices sway continuously in a GPU depth shader; a directional light regenerates
a 2048 px shadow map each active frame. Shadow receivers on the actual building
meshes apply those moving shadows while tile and ageing textures stay fixed.
There is no crossfade between lighting images. The canopy itself is invisible
in the main colour pass. Pausing ambient motion freezes the shadow map as well.
Plants, curtains, the hanging shirt and AC fan blades remain separate moving
groups. Plant hover uses raycasting and a damped spring. Clothing has pinned-top
vertex deformation and a lightweight projected moving shadow.
Door leaves belong to the static building mesh, never the vegetation animation.

Desktop framing shows an 8 m section of the current storey and its staircase,
enlarged beyond the viewport edges. Camera translation is bounded inside the
facade so mouse movement and left-window focus cannot reveal side background.
Gentle mouse-follow camera translation preserves the
frontal projection and keeps clickable window regions aligned. After climbing,
the camera settles slightly toward the left window; clicking it pushes in before
opening the corresponding full-screen project interface. Overview remains available.

## Cat and navigation

The cat is one transparent, subdivided image plane. Its front / side / back atlas
changes with the real staircase direction. The same step cycle is repeated for
all five climbs, ending at the roof. Each click on the up button plays exactly
one route. Repeated clicks during a climb cannot skip levels. The front parapets
and return slabs naturally occlude the cat.

`assets/model/cat-routes.json` is exported from the same route used in the new
Blender file. `building.json` records the geometry groups and original floor
heights. All four upper-storey windows open project hashes 1–4; their content was
empty in the previous website and remains ready for the user's project content.

## Accessibility and runtime

Background music is the user-supplied Dreamcore Apartment MP3, hosted locally in
`assets/audio/dreamcore-apartment.mp3` and looped at 35% volume. Sound on / Sound
off remembers a manual mute. Browsers that block autoplay start after a page
interaction. All four project routes pause music without resetting its position;
returning resumes unless the visitor manually turned sound off.

The up button is keyboard accessible; ArrowUp also starts a climb. Floor controls
only change the view. Home or the roof return button resets the journey.
Reduced-motion users jump to the next landing and see still ambient elements.
There is an ambient-motion pause button. Hidden tabs and project dialogs suspend
rendering; WebGL failure leaves a building poster and a reload action.

Preview locally over HTTP. Production assets are all served from this repository;
there is no CDN dependency. `?debug=1` enables read-only diagnostics used for QA.

Validation covered the animated first climb, repeated-click guard, all five
floor transitions and rooftop arrival, plant hover, moving fan / cloth / lighting,
pause, existing project navigation, reduced motion and a 390 px mobile viewport.
