# ARTESAO: figure-eight observation and test
Visual reference shows white shirt flat, horizontal figure-eight gesture guide; after movement starts, compact spiral with rounded folded lobes; three bands create six paint sectors; dye is applied, followed by immersion and final reveal. This is observational, not APK analysis.
Existing UI accumulates movement distance or angle; it does not explicitly recognize the figure-eight. Independent recognizer now validates opposite winding lobes, center crossing and closure, rejects lines/circles/half gesture and advances or reverses the fold fraction. Not yet wired into the live UI.
Native procedural cloth test (V43, 7,650 vertices for shirt) produced five independent poses. 0% and 25% free of intersections in audit; 50% audit hit 250,000 pair limit; 75% and 100% collisions. Native V47 and validated trajectory UI require separate tests; do not infer their failure from V43.
Gaps: shape fidelity, actual garment collision/preservation, band tension, dye transfer, immersion/reveal visual parity, touch Android device validation. No installation or third-party content publication.

