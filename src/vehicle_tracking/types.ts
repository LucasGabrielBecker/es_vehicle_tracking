export interface VehicleRegisteredPayload {
  vehicleRegisteredId: string;
  vehicleLicensePlate: string;
  registeredAt: Date;
}

export interface LocationTrackedPayload {
  locationTrackedId: string;
  latitude: number;
  longitude: number;
  scope: { vehicleRegisteredId: string };
}
