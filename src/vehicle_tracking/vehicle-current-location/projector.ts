import {
  createFilter,
  createQuery,
  type EventRecord,
  type EventStore,
} from "@ricofritzsche/eventstore";
import { SQL, sql } from "bun";
import type {
  LocationTrackedPayload,
  VehicleRegisteredPayload,
} from "../types";

export async function handleVehicleRegistered(
  event: EventRecord,
  connectionString: string
) {
  const pg = new SQL(connectionString);
  const payload = event.payload as unknown as VehicleRegisteredPayload;
  const { vehicleRegisteredId, vehicleLicensePlate } = payload;
  // syntax for bun inserts
  const vehicleData = {
    vehicle_registered_id: vehicleRegisteredId,
    vehicle_license_plate: vehicleLicensePlate,
    latitude: 0,
    longitude: 0,
  };
  try {
    await pg`
        INSERT INTO vehicle_current_location ${sql(vehicleData)}
        ON CONFLICT (vehicle_registered_id) DO NOTHING
        returning *;
    `;
  } catch (error) {
    console.error("Error inserting vehicle current location", {
      error,
      timestamp: new Date().toISOString(),
    });
  } finally {
    await pg.close();
  }
}

export async function handleLocationTracked(
  event: EventRecord,
  connectionString: string,
  tableName: string = "vehicle_current_location"
) {
  const pg = new SQL(connectionString);
  const payload = event.payload as unknown as LocationTrackedPayload;
  const { scope, latitude, longitude } = payload;
  const { vehicleRegisteredId } = scope;
  try {
    await pg`
        UPDATE ${sql(tableName)}
        SET latitude = ${latitude}, longitude = ${longitude}
        WHERE vehicle_registered_id = ${vehicleRegisteredId};
    `;
  } catch (error) {
    console.error("Error updating vehicle current location", {
      error,
      timestamp: new Date().toISOString(),
    });
  } finally {
    await pg.close();
  }
}

export async function rebuildVehicleCurrentLocationProjection(
  eventStore: EventStore,
  connectionString: string,
  tableName: string = "vehicle_current_location"
) {
  const pg = new SQL(connectionString);

  try {
    await pg`
        TRUNCATE TABLE ${tableName};
      `;
    console.log("=".repeat(60));
    console.log("Rebuilding vehicle current location");
    console.log("=".repeat(60));

    // Query all events from the event store using createFilter
    const filter = createQuery(
      createFilter(["VehicleRegistered", "LocationTracked"])
    );
    const { events } = await eventStore.query(filter);
    console.log(`📥 Found ${events.length} events to replay`);

    for (const event of events) {
      if (event.eventType === "VehicleRegistered") {
        await handleVehicleRegistered(event, connectionString);
      } else if (event.eventType === "LocationTracked") {
        await handleLocationTracked(event, connectionString);
      }
    }

    console.log("=".repeat(60));
    console.log("Vehicle current location rebuilt");
    console.log("=".repeat(60));
  } catch (error) {
    console.error("Error rebuilding vehicle current location", {
      error,
      timestamp: new Date().toISOString(),
    });
  } finally {
    await pg.close();
  }
}

export async function createVehicleCurrentLocationTable(
  connectionString: string,
  tableName: string = "vehicle_current_location"
) {
  const pg = new SQL(connectionString);

  try {
    await sql`
    CREATE TABLE IF NOT EXISTS ${sql(tableName)} (
      vehicle_registered_id VARCHAR(255) PRIMARY KEY,
      vehicle_license_plate VARCHAR(255),
      latitude DECIMAL(10, 8),
      longitude DECIMAL(11, 8)
    );
  `;

    console.log(`${tableName} table created`);
  } catch (error) {
    console.error("Error creating vehicle current location table", {
      error,
      timestamp: new Date().toISOString(),
    });
  } finally {
    await pg.close();
  }
}
