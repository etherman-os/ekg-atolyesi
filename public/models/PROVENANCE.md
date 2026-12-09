# Model provenance and preparation

## Exact source and terms

The runtime model is a curated subset of **BodyParts3D 4.0**, release dated **2013-05-16**, obtained directly from the [official LSDB archive](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) on **2026-09-22**. The geometry archive is `isa_BP3D_4.0_obj_99.zip`, labeled “polygon reduction rate = 99% IS-A Tree”. “99%” is the archive's reduction label, not an OrganUI accuracy claim.

The [official license page](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), last updated **2025-02-27**, specifies [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). It explicitly permits redistribution and derivative works with attribution. Required credit:

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

The downloaded OBJ comments retain an older **CC BY-SA 2.1 Japan** notice and link to that same license page. This discrepancy is explicit: we rely on the current grant from the official archive for assets downloaded there, not on older downstream copies. The archive explicitly confirmed the effective license in its [2026-11-26 notice](https://dbarchive.biosciencedbc.jp/update_histories/180). The MIT code license does not cover the model.

Authoritative sources:

- [Archive download page](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html)
- [Release 4.0 notes and coordinate diagram](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/release_4.0.html)
- [Archive database description](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html)
- Mitsuhashi et al. (2009), [doi:10.1093/nar/gkn613](https://doi.org/10.1093/nar/gkn613)

## What the source actually contains

Geometry inspection changed the initial selection. The PART-OF archive and compound concepts `FMA9533`/`FMA9556` do **not** supply intact, independently selectable right and left ventricular walls. Their mapped elements are mainly papillary muscles and a shared valve leaflet. Using them as complete ventricular walls produced a visibly incomplete heart.

The IS-A archive includes **FJ2428**, mapped to **FMA13884 — wall of ventricle**, which supplies the combined ventricular wall. The app keeps it combined. It does not split that mesh or invent a left/right tissue boundary. The separately mapped ventricular cavities are included for internal exploration; they are labeled as solid representations of chamber space, not tissue.

| Display group | Source concept | Source geometry / hierarchy |
| --- | --- | --- |
| Right atrium | FMA9457, wall of right atrium | FJ2439 / PART-OF |
| Left atrium | FMA9531, wall of left atrium | FJ2438 / PART-OF |
| Ventricular wall | FMA13884, wall of ventricle | FJ2428 / IS-A |
| Right ventricular cavity | FMA9291 | FJ2423 / PART-OF |
| Left ventricular cavity | FMA9466 | FJ2422 / PART-OF |
| Ascending aorta | FMA3736 | FJ3413 / PART-OF |
| Aortic arch | FMA3768 | FJ3411 / PART-OF |
| Pulmonary trunk | FMA8612 | FJ2966 / PART-OF |
| Superior vena cava | FMA4720 | FJ3645 / PART-OF |
| Left coronary artery tree | FMA50040 | All elements mapped to this concept / PART-OF |
| Right coronary artery tree | FMA50039 | All elements mapped to this concept / PART-OF |

Every element is assigned once. The exact tables are preserved in manifest, and every original OBJ has its own checksum, vertex count, and triangle count in [manifest.json](manifest.json). The manifest also records full input and runtime hashes. These are source mappings, not a claim of expert anatomical review.

Omitted: independently selectable valves, papillary muscles, atrial cavities, pulmonary veins, the inferior vena cava, most other vessel segments, pericardium, and surrounding organs. Vessel ends are visibly truncated. Coronary trees are selectable groups, not individually named branches. The source model represents an adult male; it is not a universal patient reference. The [release notes](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/release_4.0.html) caution about missing and incorrect anatomical representations.

## Runtime asset

The original OrganUI geometry preparation workflow is not included in this checkout. The bundled GLB is the unchanged runtime asset; the manifest records source URLs, mappings, transformation and checksums. Run `npm test` from the repository root to verify the GLB hash and the synthetic signal engine. This does not regenerate the geometry from the upstream archives.

## Anatomy text and review

Descriptions are original concise summaries of the US National Heart, Lung, and Blood Institute's [blood-flow reference](https://www.nhlbi.nih.gov/health/heart/blood-flow) and [heart anatomy reference](https://www.nhlbi.nih.gov/health/heart/anatomy), checked on 2026-09-22. No diagrams, videos, or third-party medical illustrations from those pages are redistributed. In-app reference links appear under each structure's notes.

Completed: source identifier checks, mesh inspection, and interface verification. **Not completed: review by a clinical anatomy expert, independent clinical validation, or physiological validation.** The app, README, and model dialog disclose this. The original OrganUI model was static. EKG Atölyesi applies schematic deformation and conduction animation at runtime; it is not a validated physiological or anatomical measurement model.
