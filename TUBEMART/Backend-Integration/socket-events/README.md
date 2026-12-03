# TUBEMART Socket.IO Events

## Customer (`join_user`)
- `session:invalidated` — Emitted when customer logs in on another device; previous device logs out immediately
- `order:status_updated` — Real-time order status updates
- `driver:location_updated` — Live driver GPS coordinates (`lat`, `lng`, `heading`)

## Driver (`join_driver`)
- `order:new_request` — New delivery request
- `order:assigned` — Order assigned to driver with customer delivery coordinates & address details
- `order:cancelled` — Order cancelled
- `driver:earnings_updated` — Real-time earnings update
