import type { EventStore } from "@ricofritzsche/eventstore";
import { randomUUIDv7 } from "bun";
import type { GetVehicle } from "./q_get_vehicle";

export class TrackLocationCommand {
  constructor(
    private readonly eventStore: EventStore,
    private readonly getVehicle: GetVehicle
  ) {}

  async execute(
    vehicleLicensePlate: string,
    latitude: number,
    longitude: number
  ): Promise<{ locationTrackedId: string }> {
    const vehicle = await this.getVehicle.execute(vehicleLicensePlate);
    const vehicleRegisteredId = vehicle.vehicleRegisteredId;
    const locationTrackedId = randomUUIDv7().toString();
    await this.eventStore.append([
      {
        eventType: "LocationTracked",
        payload: {
          locationTrackedId,
          latitude,
          longitude,
          scope: { vehicleRegisteredId },
        },
      },
    ]);
    return { locationTrackedId };
  }
}
