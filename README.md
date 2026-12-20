# RescueGrid | Emergency route planner

An ambulance takes 11 minutes to reach Chowk Kumharan from Nishtar. What happens if the bridge between Ghanta Ghar and Old City closes?

RescueGrid finds a 14-minute route through Fort Colony. You can close more roads, add traffic or move the incident to see when a detour is still possible. The names come from Multan, but the roads, stations and travel times are fictional. Use this map for classroom exercises only.

## Try the bridge closure

Open `EmergencyRoutePlanner.html` in a browser. The map and the code are in that file, so you can run it offline.

1. Select **Reset** to start at Nishtar with all roads open.
2. In the **Normal roads** menu, choose **Bridge closure**. The closed road turns red. The orange line shows the new route.
3. Open **Analysis** to compare the stops and travel times.

| Road conditions | Stops between Nishtar and Chowk Kumharan | Travel time |
| --- | --- | --- |
| All roads open | Kachehri → Ghanta Ghar → Old City | 11 min |
| Bridge closed | Kachehri → Ghanta Ghar → Fort Colony | 14 min |

The first five minutes are the same on both routes. From Ghanta Ghar, the trip through Old City takes 2 + 4 minutes. Going through Fort Colony takes 3 + 6 minutes. That explains the three-minute delay.

For a case with no detour, choose **Isolated zone**. The two roads into South Gate close. Select **Restore** beside either road to see which route opens up.

## Use your own scenario

Choose a service, then pick a starting point. **Nearest available station** compares travel times from every station for that service. The simulation assumes all units are available. If two stations tie, the first one in the data file wins.

Click a location to move the incident. With **Close road** selected, click a road to close it and click again to reopen it. **Add traffic** works the same way and adds five minutes. Each road can have only one condition, so adding traffic to a closed road reopens it with a delay.

Use **Undo** to reverse a road edit. You can undo up to 50 changes. Loading a preset, replaying a trip or pressing Reset clears that list. **Normal roads** clears road conditions and keeps the current endpoints. The other presets load their own dispatch and incident.

On the map, A marks the start and B marks the incident. AB means the crew is already there. A green plus sign marks another station for the selected service. A dark arrow shows a one-way road. White arrows follow the orange route. Select **+** to zoom in, scroll to move around the map and select **Fit** to see the whole network. On a phone, use **Choose a road by name** if the labels are too small. Keyboard users can tab to roads or locations and press Enter or Space.

**Save route** keeps the start setting, destination and road conditions. Use **History** to replay or delete a saved trip. The browser keeps the most recent 30 entries. If it blocks local storage, the entries last until you reload or close the page.

## Run the C++ version

The console and browser use the same map. The console lets you choose endpoints by ID, change road conditions and compare routes. The browser adds the interactive map, automatic station selection, saved trips and a Bellman-Ford check.

Extract the ZIP, open a terminal in the folder containing `city.txt` and compile with a C++17 compiler.

```sh
g++ -std=c++17 -Wall -Wextra planner.cpp -o planner
```

Run `.\planner.exe` in Windows PowerShell or `./planner` on Linux or macOS. Enter each number separately when prompted.

| Task | Menu choice | Next inputs |
| --- | --- | --- |
| Plan the original trip | 1 | Start 1, destination 13 |
| Close the bridge | 2 | Road 23 |
| Check the detour | 1 | Start 1, destination 13 |
| Reopen all roads and clear traffic | 4 | None |
| Cut off South Gate | 2 twice | Road 15 on the first pass, road 30 on the second |
| Check South Gate | 1 | Start 1, destination 19 |
| Exit | 0 | None |

## How the planner works

The first line of `city.txt` gives the number of locations. Each location has map coordinates, a service and a name. A dash means there is no station there. Location IDs and road IDs each start at zero and follow file order.

For example, the road entry `7 12 2 B` connects Ghanta Ghar (7) and Old City (12). It takes two minutes in either direction. The planner stores two directed edges for a two-way road (`B`) and one for a one-way road (`F`). Closing a road removes every edge for that road from the current graph.

Dijkstra’s algorithm keeps the best time found so far for each location. It picks the unvisited location with the shortest known time. Since every road takes a positive amount of time, going through another unvisited location cannot beat that time. Each time the algorithm finds a faster route, it records the previous stop. Following those stops backwards gives the route.

Breadth-first search (BFS) follows open roads in their allowed directions. Any location it misses is unreachable from the chosen start. The browser also runs Bellman-Ford to check the travel times independently.

| Algorithm | Time per starting point | Why |
| --- | --- | --- |
| Dijkstra | O(V² + E) | Each step scans the locations to pick the next one. Each outgoing edge is checked once at most. |
| BFS | O(V + E) | Each reachable location enters the queue once. |
| Bellman-Ford | O(VE) worst case | Each of up to V − 1 passes checks all directed edges. |

V counts locations and E counts open directed edges. The adjacency lists use O(V + E) space. Each algorithm uses O(V) extra space per run. Automatic dispatch runs Dijkstra and BFS once per candidate station and keeps the results for comparison. The normal and current journeys use the same start so the time difference measures the effect of the road changes.

## Edit and test

Edit the layout in `template.html` and `style.css`, the map in `map.js`, the controls in `app.js` and the browser algorithms in `engine.js`. The browser presets depend on the 20 locations and 35 roads in their supplied order. Keep their IDs stable when editing travel times. The C++ version lives in `planner.cpp`. After changing the browser files or map, run `python build.py` with Python 3. This replaces the generated HTML, so make edits in the source files.

Run `python tests/run.py` from the project folder with Python 3, g++ and Node.js 18 or newer. The test runner rebuilds the offline app, compiles both C++ programs in a temporary folder and checks the two implementations against the same cases.

The supplied map has 400 ordered start and destination pairs. The suite checks every pair in 200 configurations, including complete isolation, individual closures, traffic delays and mixed conditions. See [QA.md](QA.md) for expected results, browser checks and limitations.

## CS332 group

Design and Analysis of Algorithms, Fall 2026

| Group member | Registration number |
| --- | --- |
| Muhammad Ali | 243548 |
| Hassan Raza | 233541 |
| Abdul Fatir | 243526 |
| Syed Hussain Mehdi | 243586 |

The project follows the emergency routing scenario in the CS332 brief. The group used the earlier [Emergency Simulator](https://github.com/wasay123q/DAA-project) as a reference for the routing and road closure features. RescueGrid uses a separate dataset and new C++ and JavaScript implementations. ChatGPT assisted with the code, tests and documentation.
