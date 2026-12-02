# Blue Window House — interactive building

The `dist/` folder is a standalone static site for the existing GitHub Pages repository.
It uses locally hosted Three.js 0.170.0 and a Draco-compressed GLB exported from the
original V8 Blender building. No remote rendering service is required.

## Visuals

The camera stays in frontal orthographic view. The GLB contains the original
building and switchback staircase geometry, consolidated into 17 render groups.
Camera-projected appearance atlases preserve Blender's procedural tile ageing,
glass treatment and contours. This export is intended for the fixed front camera,
not arbitrary orbiting around the building.

Two Blender light states with a larger canopy offset blend on an approximately
nine-second cycle, so dappled lighting changes visibly while tile texture stays fixed.
Plants, curtains, the hanging shirt and AC fan blades remain separate moving
groups. Plant hover uses raycasting and a damped spring. Clothing has pinned-top
vertex deformation and a lightweight projected moving shadow.
Door leaves belong to the static building mesh, never the vegetation animation.

Desktop framing fits the facade width to the screen, showing the current storey
and its staircase together. Gentle mouse-follow camera translation preserves the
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
heights. The existing three project hashes remain supported; their content was
empty in the previous website and remains ready for the user's project content.

## Accessibility and runtime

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
