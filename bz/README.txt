Bezaleel Electrical Solution - frontend (static HTML/CSS/JS, no build step)

Open index.html in a browser (or serve the folder).
Demo accounts (any password; pick the matching role on the sign-in page):
  admin@bezaleel.com      Admin
  tech@bezaleel.com       Electrician
  customer@example.com    Customer (or sign up for a new one)

Data is kept in the browser (localStorage) so the pages work together.
To connect later: real login/roles, a database, real email sending (job
allocation + emergency alerts are shown in a demo outbox), and file storage
for gallery photos/videos.

Smart estimate (estimate.html): customer picks services, enters rooms (and optionally attaches the plan photo); the system draws a suggested layout of lights, sockets, switches, AC, cameras and cable routes, lists materials and gives a budget, which can be sent as a request. Customers can also call or email (footer, home page and estimate page).
Admin > Pricing: edit unit prices, labour rate and the company email/phone shown to customers (defaults are placeholders).

Update: language and theme are switches; responsive layout; layout view shows each cable type (lighting, sockets, AC/cooker/heater, CCTV) with a circuit table; currency is XAF (default prices drafted at about 600 XAF per USD - edit in Admin > Pricing and Admin > Services).

Plan drop: dropping a floor-plan image on estimate.html reads the rooms in the browser (wall detection, no server/AI), scales them with the house width the customer enters, then draws lights, switches, sockets, AC, cameras and colour-coded cables on top of the plan and computes the budget. Works best on clean line-drawn plans; rooms can be corrected afterwards.

Update: profile page (name, email, phone, address, photo) for all roles; mobile top bar shows only search + sign-in/profile (language and theme switches move to the page footer on mobile).

Manual rooms are now arranged into one compact building plan (outer wall, shared inner walls, corridor between two bands of rooms, veranda in front). A dropped plan is shown at full strength with the electrical symbols drawn on it; if rooms cannot be separated the whole building is estimated as one space.

Plan reading v2: reads the room labels on the plan (OCR, needs internet), finds doors between rooms, runs cables through the real doors from a distribution board at the main entrance, places switches next to the entry door, sockets/appliances/AC/cooker on the real walls (away from doors), lights spread inside the real room shape, indoor cameras opposite the door looking at the entrance plus outdoor cameras at corners and at each outside door.

Plan reading v3: ignores the page frame, title/legend boxes and coloured symbols already drawn on the plan; reads at higher resolution; links rooms whose doors are hidden; assumes the entrance at the lowest room if none is visible; CCTV shown with symbols only, none in bathrooms, always at the entrance; Indonesian room names understood.

Layout sheets: one clean sheet per chosen service (lighting, power and sockets, air conditioning, CCTV), each with legend, scale bar and a short explanation; the dropped plan is redrawn with walls only (old symbols, titles and frames removed) and cropped to the building. Price range removed from the service cards.

Wiring plan sheet (junction boxes, supply cables through doors, lighting/socket/dedicated cables with sizes, circuit tags); small rooms (WC/bathrooms) and open verandas/balconies inside the outline are detected and get lights; outdoor lights at every outside door.

Lighting rules: entrance outdoor light switched from inside; two-way second switch in bedrooms and large rooms (far side / by the bed); extra lights where part of a room would otherwise be dark (so bathrooms merged into a hall still get light).

Plan understanding step: after a plan is dropped the page shows every room it found (coloured outline, name, doors, entrance) before the layout. The customer can rename/retype/delete rooms or tap on the plan to add a missed room; the layout and budget rebuild from the confirmed rooms.

Layouts follow the conventions of other electrical-plan tools: a lighting plan (curved dashed line from each switch to the lights it controls, panel as a labelled box), a power plan, plus wiring/AC/CCTV sheets. Every room, bathrooms and toilets included, gets a light; small enclosed rooms missed by the reader are found automatically; lights are linked to the nearest switch.

If the database cannot be reached the login and signup pages now say so (with the reason) instead of falling back to demo accounts.
