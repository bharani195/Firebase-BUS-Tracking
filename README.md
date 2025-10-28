# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at `src/app/page.tsx`.

## Driver GPS updates

Drivers (or a lightweight mobile app) can push their live position to the dashboard with

```
POST /api/bus-locations
Content-Type: application/json

{
	"apiKey": "<DRIVER_LOCATION_API_KEY>",
	"busId": "bus_01",
	"latitude": 11.24561,
	"longitude": 77.49132,
	"timestamp": "2025-10-28T11:42:00.000Z"
}
```

Add `DRIVER_LOCATION_API_KEY` to your `.env` (or omit it entirely to keep the endpoint open during local testing). Each POST records a new location in MongoDB; the student dashboard polls every few seconds and re-centers to the freshest coordinates.
