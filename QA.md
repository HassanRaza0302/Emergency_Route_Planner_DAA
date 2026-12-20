# RescueGrid test record

## Repeat the automated checks

Run `python tests/run.py` in the extracted project folder. A successful run prints 80,000 route checks, 13 invalid map checks for JavaScript, the simulated control checks and 14 invalid map checks for C++.

The 200 configurations include one open network, 35 single closures, the isolated South Gate, 35 individual delays, rush hour, a complete shutdown and 126 repeatable combinations of closures and delays. Each one covers all 400 ordered pairs, including 20 trips that begin and end at the same location.

The C++ test uses Floyd-Warshall to compute reference distances. It verifies Dijkstra, checks the roads and costs in each reconstructed path, and compares BFS reachability against the reference. Node.js checks the browser algorithms against those distances and verifies the JavaScript paths. The reference shares the C++ graph builder. The JavaScript graph builder reads the same data independently.

The console tests cover invalid menu input, invalid location IDs, traffic, closures, a reset and an unreachable destination. The data tests include missing fields, invalid service names, coordinates outside the map, repeated directions, self-loops, invalid endpoints, zero or negative weights and unexpected fields. The simulated page tests also cover corrupt saved entries, unavailable storage and the 30-trip limit.

## Chrome walkthrough

These checks passed in the preview. Start with Reset unless a row describes a continuation.

| Action | Expected result |
| --- | --- |
| Open the planner | Nishtar to Chowk Kumharan takes 11 minutes. |
| Close Ghanta Ghar to Old City on the map | The route runs through Fort Colony in 14 minutes. |
| Undo the closure | The 11-minute route returns. |
| Choose the same bridge from the road list and close it | The 14-minute route returns. |
| Use Add traffic on Kachehri to Ghanta Ghar | The route through Saddar takes 15 minutes. |
| Save that trip, reload, replay it and delete the saved entry | Replay shows the 15-minute trip. Deleting it removes the entry. |
| Pick Nishtar as the incident and start | The map shows AB. Travel time is zero. |
| Select Isolated zone, then Analysis | South Gate is unreachable. BFS reaches 19 locations. |
| Reopen the road from Stadium to South Gate | The trip takes 17 minutes. |
| Choose Rush hour | The trip takes 16 minutes. |
| Select Nearest available station for an ambulance | City Hospital is two minutes away. |
| Switch to Fire, then Police | North Station takes eight minutes. Fort Colony takes six. |
| Press Enter on the bridge road | The bridge closes and keyboard focus remains on the road. |
| Use Zoom in, then Fit | The overview returns. |

## Scope

The visual checks used desktop Chrome and Chrome frames 320 and 390 CSS pixels wide. The phone layouts show a trip summary above the map and offer a road picker below it. These checks do not cover physical touch devices, other browser engines or a full screen-reader audit.

The C++ reference suite passed with AddressSanitizer and UndefinedBehaviorSanitizer. LeakSanitizer could not run under the environment's process tracing. The elapsed time printed by the test runner measures the JavaScript route checks only. It excludes compilation, C++ execution and browser rendering.
