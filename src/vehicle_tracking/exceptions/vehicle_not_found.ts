// custom exception for vehicle not found
export class VehicleNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VehicleNotFoundException";
  }
}
