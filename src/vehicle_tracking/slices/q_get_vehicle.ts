import {
  createFilter,
  createQuery,
  type EventStore,
} from "@ricofritzsche/eventstore";
import type { VehicleRegisteredPayload } from "../types";
import { VehicleNotFoundException } from "../exceptions/vehicle_not_found";

export interface VehicleInfo {
  vehicleRegisteredId: string;
  vehicleLicensePlate: string;
  registeredAt: Date;
}

export class GetVehicle {
  constructor(private eventstore: EventStore) {}

  async execute(vehicleLicensePlate: string): Promise<VehicleInfo> {
    const query = createQuery(
      createFilter(["VehicleRegistered"], [{ vehicleLicensePlate }])
    );
    const context = await this.eventstore.query(query);

    let contextModel: VehicleInfo | null = null;
    for (const event of context.events) {
      if (event.eventType === "VehicleRegistered") {
        const payload = event.payload as unknown as VehicleRegisteredPayload;
        contextModel = {
          registeredAt: new Date(payload.registeredAt),
          vehicleLicensePlate: payload.vehicleLicensePlate,
          vehicleRegisteredId: payload.vehicleRegisteredId,
        };
      }
    }

    if (!contextModel) {
      throw new VehicleNotFoundException("Vehicle not found");
    }

    return contextModel;
  }
}
