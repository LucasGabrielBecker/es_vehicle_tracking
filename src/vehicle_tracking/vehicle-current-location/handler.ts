import { sql, SQL } from "bun";

export async function queryHandler(
  connectionString: string,
  vehicleRegisteredId: string
) {
  const pg = new SQL(connectionString);

  try {
    const rows =
      (await sql`
            SELECT * FROM vehicle_current_location WHERE
            vehicle_registered_id = ${vehicleRegisteredId}
            limit 1;
        `.values()) ?? [];
    const [_, vehicleLicensePlate, latitude, longitude] = rows[0] || [];
    return {
      vehicleRegisteredId,
      vehicleLicensePlate,
      latitude,
      longitude,
    };
  } catch (error) {
    console.error("Error querying vehicle current location", {
      error,
      timestamp: new Date().toISOString(),
    });
  } finally {
    await pg.close();
  }
}
