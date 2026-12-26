// Shapes of the JSON the API sends to the browser (dates arrive as ISO strings).
export type EventDTO = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
  status: "ACTIVE" | "CANCELLED";
};
