import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Overlays from "@/components/Overlays";
import BookingFlow from "./BookingFlow";

export const metadata: Metadata = {
  title: "Book a treatment | Green Day Spa",
  description:
    "Send a booking enquiry to Green Day Spa in Egmore, Mylapore, Kilpauk or Puducherry. The branch calls you to confirm your slot.",
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ treatment?: string; plan?: string }>;
}) {
  const { treatment, plan } = await searchParams;
  return (
    <>
      <Header instant />
      <main id="main">
        <BookingFlow initialTreatment={plan ? "membership" : treatment} initialPlan={plan} />
      </main>
      <Footer />
      <Overlays />
    </>
  );
}
