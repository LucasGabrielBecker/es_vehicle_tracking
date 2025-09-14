import type { EventStore } from "@ricofritzsche/eventstore";
import { randomUUIDv7 } from "bun";

export class RegisterVehicleCommand {
  constructor(private readonly eventStore: EventStore) {}

  async execute(
    vehicleLicensePlate: string
  ): Promise<{ vehicleRegisteredId: string }> {
    const vehicleRegisteredId = randomUUIDv7().toString();
    await this.eventStore.append([
      {
        eventType: "VehicleRegistered",
        payload: {
          vehicleRegisteredId,
          vehicleLicensePlate,
          registeredAt: new Date().toISOString(),
        },
      },
    ]);
    return { vehicleRegisteredId };
  }
}
