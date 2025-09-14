import type {
  EventRecord,
  EventStore,
  HandleEvents,
} from "@ricofritzsche/eventstore";
import { handleLocationTracked, handleVehicleRegistered } from "./projector";

/**
 * Starts the vehicle current location projection listener which processes incoming events from the event store and
 * updates the vehicle current location projection in response to different event types such as registering a vehicle,
 * tracking a vehicle's location.
 *
 * @param {EventStore} eventStore - The event store used to subscribe and listen for events.
 * @param {string} connectionString - The database connection string used for handling vehicle current location projection updates.
 * @return {Promise<() => Promise<void>} A promise that resolves to a function which can be called to stop the listener by unsubscribing from the event store.
 */
export async function startVehicleCurrentLocationListener(
  eventStore: EventStore,
  connectionString: string
) {
  const handleEvents: HandleEvents = async (events: EventRecord[]) => {
    for (const event of events) {
      try {
        switch (event.eventType) {
          case "LocationTracked":
            await handleLocationTracked(event, connectionString);
            break;
          case "VehicleRegistered":
            await handleVehicleRegistered(event, connectionString);
            break;
          default:
            break;
        }
      } catch (error) {
        console.error("Error handling event", {
          error,
          timestamp: new Date().toISOString(),
        });
      }
    }
  };

  const subscription = await eventStore.subscribe(handleEvents);

  return async () => {
    await subscription.unsubscribe();
  };
}
