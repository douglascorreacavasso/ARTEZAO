# V47 native cloth investigation: 24 of 600 steps

Native V47 configuration, actual native shirt mesh (7,650 vertices) and native triangle auditor tested. Baseline steps 1 and 4 free; collisions at steps 8, 16 and 24. Weighted stretch at 24 = 0.953%, maximum 72.67%. This does not measure final 600-step geometry.

Hypothesis A: repeat point contact after final edge projections. Rejected: exactly identical positions/audit results for the checked trajectory.

Hypothesis B: reduce export shell thickness only, 0.06 / 0.03 / 0.015. Rejected as sufficient repair: all nine checks at steps 8/16/24 collide. No thinning was applied to the product.

Hypothesis C: slower guide and smaller timestep. Guide k=0.20 lowered endpoint weighted stretch from 0.953% to 0.572%, max strain from 72.67% to 32.60%; k=0.25 with half angular timestep to 0.633% weighted and max 45.04%. Neither eliminated detected collisions.

Next: implement local non-neighbor triangle or edge/face contact constraint and analyze collision pairs, preserve thickness and edge lengths; do not disable collision checks. Keep validated paths blocked rather than approving unverified states. Figure-eight detector remains an independent candidate, not integrated into production.
