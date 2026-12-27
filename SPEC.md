# Engine

build a fully procedural, GPU-driven nature rendering engine that synthesizes an entire ecosystem from mathematical functions, physical processes and biological growth rules.

The goal would be to ship only code and numerical parameters. No imported meshes, photographs, textures, HDRIs, vegetation cards or pretrained models.

Everything would be generated at runtime using Rust, wgpu, WebAssembly and WGSL compute shaders.

## 1. Procedural world generation

The foundation would be a continuous representation of the natural environment, generated deterministically from a single seed.

The engine would simulate environmental properties such as

- Geological formations and sediment layers
- Hydraulic and thermal erosion
- Soil composition and moisture
- Sunlight exposure and canopy coverage
- Water accumulation and drainage
- Nutrient availability and competition for space

These properties would determine what grows where.

A fallen tree would retain moisture, encourage moss growth, cast shadows, suppress grass underneath it and gradually develop fungal colonies.

This interconnectedness is essential for convincing natural environments.

Research: Realistic Modeling and Rendering of Plant Ecosystems (https://www.algorithmicbotany.org/papers/ecosys.sig98.html)

## 2. Hybrid geometry rendering

I would combine several rendering techniques, selecting each according to the physical structure being represented.

| Natural element | Rendering technique |
|---|---|
| Terrain | Procedural heightfields and adaptive geometry |
| Cliffs and rocks | Hierarchical signed distance fields |
| Trunks and roots | Smooth SDF unions and adaptive meshing |
| Branches | Parametric tapered splines |
| Leaves | Curved surfaces with analytic Bézier contours |
| Grass | GPU-generated parametric ribbons |
| Ferns | Recursive botanical subdivision |
| Flowers | Parametric petal and reproductive structures |
| Moss | Microgeometry and volumetric density fields |
| Clouds and fog | Volumetric raymarching |
| Water | Dynamic heightfields and optical simulation |

This would allow each natural structure to have an efficient representation that preserves its characteristic detail.

## 3. Biological vegetation generation

Every plant would be generated through a simplified biological growth model.

### Trees

Trees would develop using a combination of space colonization algorithms, branching grammars, phototropism and mechanical constraints.

The simulation would account for

- Competition for sunlight
- Branch thickness and structural load
- Gravity and prevailing wind
- Branch mortality
- Root expansion around obstacles
- Age-dependent bark development
- Broken branches and healed wounds

SDFs would create continuous organic transitions between trunks, branches and roots.

The 2025 paper Real-Time GPU Tree Generation (https://gpuopen.com/download/Real-Time_GPU_Tree_Generation.pdf) is particularly relevant. Its researchers demonstrated 1,200 procedurally generated trees and bushes from just 51 KiB of input data.

### Leaves and flowers

I would explore adapting the Slug algorithm (https://terathon.com/blog/decade-slug.html) to botanical rendering.

Each leaf would consist of a curved three-dimensional surface with mathematically defined boundaries.

Its shader would generate

- Serrated and irregular edges
- Primary and secondary veins
- Chlorophyll distribution
- Insect damage and fungal discoloration
- Drying and curling
- Surface roughness and microscopic structure
- Translucency and light transmission

Vein networks could follow biological growth algorithms similar to those described in Modeling and Visualization of Leaf Venation Patterns (https://algorithmicbotany.org/papers/venation.sig2005.html).

### Grass

Each blade would be an independently generated, tapered, curved surface.

Grass would grow in correlated clusters, with different species, ages, orientations, moisture levels and degrees of decay.

Analytic edge coverage would help preserve extremely thin blades as they move across individual pixels.

## 4. Completely procedural materials

This is arguably the most challenging part of achieving asset-free photorealism.

Every material would be synthesized through a combination of mathematical functions and simulated weathering.

I would use

- Fractal Brownian motion
- Worley and cellular noise
- Domain warping
- Reaction-diffusion systems
- Directional noise fields
- Procedural fracture networks
- Multiscale displacement
- Simulated erosion and decomposition

For example, a rock would have geological layers, fractures, exposed mineral deposits, erosion, microscopic pores, wet regions, moss and lichen.

Each feature would contribute to physically based material properties, including albedo, roughness, displacement, normals and reflectance.

Expensive material synthesis would run in compute shaders and cache its results in GPU-generated texture pages.

There would be zero authored texture assets, while still benefiting from hardware texture filtering and caching.

## 5. Physically based lighting

Lighting would be one of the highest priorities.

I would implement a hybrid global illumination system combining

- Physically based sunlight and atmospheric scattering
- Cascaded directional shadows
- Contact shadows
- Dynamic diffuse irradiance probes
- Screen-space indirect illumination
- SDF-based ambient occlusion
- Translucent foliage shading
- Multiple-scattering approximations
- Volumetric light shafts

Leaves would transmit sunlight according to their thickness, pigmentation and internal structure. Dense vegetation would produce green-tinted indirect illumination, while wet surfaces would reflect the surrounding sky.

The sky itself would be generated through atmospheric simulation, including Rayleigh scattering, Mie scattering and volumetric clouds.

Research: A Scalable and Production Ready Sky and Atmosphere Rendering Technique (https://onlinelibrary.wiley.com/doi/full/10.1111/cgf.14050)

## 6. Unified environmental physics

The environment would share a continuous, spatially varying wind simulation.

A gust travelling through the forest would affect everything coherently.

- Tree branches would sway according to their mass and stiffness.
- Leaves would flutter and twist around their attachment points.
- Grass would bend in travelling waves.
- Flowers would oscillate and recover.
- Water would develop directional ripples.
- Fog, pollen and airborne particles would drift.

Nearby vegetation would use spring systems and constraint-based physics, allowing persistent deformation, collisions and gradual recovery.

The camera would behave like a physical object moving through this environment, displacing vegetation and disturbing water.

## 7. Water and underwater rendering

Water would use multiple simulation scales.

- Shallow-water equations for large disturbances
- Wave propagation for local interactions
- Procedural capillary waves for microscopic surface detail
- Fresnel reflections and refraction
- Wavelength-dependent absorption
- Suspended sediment and underwater scattering
- Dynamic caustics
- Foam, bubbles and surface tension

When passing through the water surface, the camera would accumulate physically simulated droplets that merge, slide, distort the image and gradually evaporate.

## 8. Computational photography

The final image should resemble footage captured through a physical camera.

I would simulate

- Finite aperture and depth of field
- Physically plausible motion blur
- Adaptive exposure
- Lens distortion
- Subtle chromatic aberration
- Highlight blooming
- Sensor noise
- Temporal supersampling
- Filmic colour response

These effects would remain subtle. Their purpose is to reproduce the optical characteristics of real footage.

## 9. Achieving 60 fps in WebGPU at 720p or lower (soft target)

Prioritize photorealism throughout the flyable volume, including underwater. Aim for 60 fps at 1280 × 720 or lower as a secondary goal. Allow dynamic resolution below 720p in the frame-rate profile. On faster GPUs the scene should scale to higher resolutions while maintaining interactive frame times.

The central optimization principle would be generating detail according to its projected size on screen.

| Distance | Representation |
|---|---|
| 0–2 m | Individual leaves, veins, microgeometry and detailed physics |
| 2–10 m | Detailed procedural vegetation with simplified materials |
| 10–40 m | Adaptive branch and foliage geometry |
| 40–150 m | Aggregated foliage clusters and density representations |
| 150 m+ | Volumetric canopy and procedural landscape representations |

These transitions would be continuous, with persistent world-space identities to minimize popping and flickering.

The rendering pipeline would use GPU compute shaders, visibility culling, indirect draws, temporal reconstruction and adaptive resolution.

My initial GPU budget would be approximately

| Rendering stage | Target |
|---|---:|
| Physics and procedural updates | 1.5 ms |
| Visibility and geometry generation | 1.5 ms |
| Geometry rasterization | 4.0 ms |
| Shadows and global illumination | 3.5 ms |
| Water and reflections | 1.5 ms |
| Atmospheric simulation | 1.5 ms |
| Temporal reconstruction and optics | 2.0 ms |
| Total | 15.5 ms |

These are engineering targets requiring validation, particularly on your M1.

———

## The guiding philosophy

Simulate the processes that create nature.

Instead of placing a moss-covered rock beside a pond, generate a geological formation, fracture it, erode it, expose it to moisture, calculate its sunlight exposure and allow moss to colonize suitable regions.

The same principle applies to every blade of grass, every branch and every patch of soil.
