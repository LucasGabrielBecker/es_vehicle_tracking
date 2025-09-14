import { zValidator } from "@hono/zod-validator";
import { PostgresEventStore } from "@ricofritzsche/eventstore";
import { Hono } from "hono";
import z from "zod";
import { RegisterVehicleCommand } from "./src/vehicle_tracking/slices/c_register_vehicle";
import { TrackLocationCommand } from "./src/vehicle_tracking/slices/c_track_location";
import { VehicleNotFoundException } from "./src/vehicle_tracking/exceptions/vehicle_not_found";
import { GetVehicle } from "./src/vehicle_tracking/slices/q_get_vehicle";
import {
  createVehicleCurrentLocationTable,
  queryHandler,
  startVehicleCurrentLocationListener,
} from "./src/vehicle_tracking/vehicle-current-location";

const connectionString =
  process.env.DATABASE_URL ||
  "postgres://postgres:postgres@localhost:5432/vehicle_tracking";
const eventstore = new PostgresEventStore();

await eventstore.initializeDatabase();

await startVehicleCurrentLocationListener(eventstore, connectionString);

await createVehicleCurrentLocationTable(connectionString);
const registerVehicleSchema = z.object({
  vehicleLicensePlate: z
    .string({ message: "Vehicle license plate must be a string" })
    .min(1, { message: "Vehicle license plate is required" })
    .describe("The license plate of the vehicle"),
});

const trackLocationSchema = z.object({
  vehicleLicensePlate: z
    .string({ message: "Vehicle registered id must be a string" })
    .min(1, { message: "Vehicle registered id is required" })
    .describe("The license plate of the vehicle"),
  latitude: z
    .number({ message: "Latitude must be a number" })
    .describe("The current latitude of the vehicle"),
  longitude: z
    .number({ message: "Longitude must be a number" })
    .describe("The currentlongitude of the vehicle"),
});

const getVehicleCurrentLocationSchema = z.object({
  vehicleRegisteredId: z
    .string({ message: "Vehicle registered id must be a string" })
    .min(1, { message: "Vehicle registered id is required" })
    .describe("The registered id of the vehicle"),
});

const app = new Hono();

app.post(
  "/register-vehicle",
  zValidator("json", registerVehicleSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { vehicleLicensePlate } = body;
    const registerVehicleCommand = new RegisterVehicleCommand(eventstore);
    const { vehicleRegisteredId } = await registerVehicleCommand.execute(
      vehicleLicensePlate
    );
    return c.json({ vehicleRegisteredId });
  }
);

app.post(
  "/track-location",
  zValidator("json", trackLocationSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { vehicleLicensePlate, latitude, longitude } = body;
    const trackLocationCommand = new TrackLocationCommand(
      eventstore,
      new GetVehicle(eventstore)
    );

    try {
      const { locationTrackedId } = await trackLocationCommand.execute(
        vehicleLicensePlate,
        latitude,
        longitude
      );
      return c.json({ locationTrackedId });
    } catch (error) {
      console.error("Error tracking location", {
        error,
        timestamp: new Date().toISOString(),
      });
      if (error instanceof VehicleNotFoundException) {
        return c.json(
          {
            error:
              "The vehicle with the given license plate was not found. You need to register the vehicle first.",
          },
          404
        );
      }
      return c.json({ error: "Internal server error" }, 500);
    }
  }
);

app.get(
  "/vehicle-current-location/:vehicleRegisteredId",
  zValidator("param", getVehicleCurrentLocationSchema),
  async (c) => {
    const { vehicleRegisteredId } = c.req.valid("param");
    console.log("vehicleRegisteredId", vehicleRegisteredId);
    const vehicleCurrentLocation = await queryHandler(
      connectionString,
      vehicleRegisteredId
    );
    return c.json(vehicleCurrentLocation);
  }
);

export default app;
