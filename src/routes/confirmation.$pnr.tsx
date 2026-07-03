import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { 
  CheckCircle2, Download, Calendar, MapPin, Bus, 
  User, Phone, Ticket as TicketIcon, Headphones, Info, 
  ArrowRight, XCircle
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { cancelBooking, getBookingByPNR, formatINR, type Booking } from "@/lib/bus-data";

export const Route = createFileRoute("/confirmation/$pnr")({
  head: () => ({ meta: [{ title: "Booking Confirmed — BuSBooking" }] }),
  component: ConfirmationPage,
});

const BarcodeSVG = ({ value }: { value: string }) => {
  // A barcode pattern of black and white lines (80 lines)
  const pattern = "101001101101011001011010010110011011010110010110100101100110110101100101101001";
  return (
    <div className="flex flex-col items-center justify-center bg-white p-3 rounded-lg border border-border/60 max-w-[280px] mx-auto">
      <svg className="w-full h-10" viewBox="0 0 100 40" preserveAspectRatio="none">
        <g fill="black">
          {Array.from(pattern).map((char, index) => {
            if (char === "1") {
              const width = index % 3 === 0 ? 1.3 : index % 5 === 0 ? 0.6 : 0.8;
              return (
                <rect
                  key={index}
                  x={index * 1.2}
                  y="0"
                  width={width}
                  height="40"
                />
              );
            }
            return null;
          })}
        </g>
      </svg>
      <div className="text-[10px] font-mono tracking-[0.25em] text-muted-foreground mt-1.5 font-bold uppercase">{value}</div>
    </div>
  );
};

function ConfirmationPage() {
  const { pnr } = Route.useParams();
  const queryClient = useQueryClient();
  const [isDownloading, setIsDownloading] = useState(false);

  const { data: booking, isLoading } = useQuery({
    queryKey: ["booking", pnr],
    queryFn: () => getBookingByPNR(pnr)
  });

  const generateVectorPDF = async () => {
    // Dynamic imports prevent bundler loading failures
    const jsPDFModule = await import("jspdf");
    const jsPDF = (jsPDFModule as any).jsPDF || (jsPDFModule as any).default || jsPDFModule;

    if (!booking) {
      throw new Error("No booking data found");
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    // Branding Colors (RedBus Theme)
    const brandRed = [216, 78, 85]; // #d84e55
    const textDark = [31, 41, 55]; // #1f2937
    const textMuted = [107, 114, 128]; // #6b7280
    const bgLight = [249, 250, 251]; // #f9fafb
    const borderGray = [229, 231, 235]; // #e5e7eb

    let y = 15;

    // 1. Header Banner
    pdf.setFillColor(brandRed[0], brandRed[1], brandRed[2]);
    pdf.rect(15, y, 180, 25, "F");

    // Header Text
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.text(booking.operatorName.toUpperCase(), 20, y + 10);
    
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text(booking.busType, 20, y + 18);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text(isCancelled ? "CANCELLED" : "CONFIRMED", 190, y + 12, { align: "right" });
    pdf.setFontSize(8);
    pdf.text("e-Ticket", 190, y + 18, { align: "right" });

    y += 25;

    // 2. Info Bar (PNR, Date, Status)
    pdf.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
    pdf.rect(15, y, 180, 10, "F");
    pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    pdf.rect(15, y, 180, 10, "D");

    pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(`PNR: ${booking.pnr}`, 20, y + 6.5);
    pdf.text(`Booking Date: ${bookingDate}`, 90, y + 6.5);
    
    const statusColor = isCancelled ? [220, 38, 38] : [22, 163, 74];
    pdf.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
    pdf.text(`Status: ${isCancelled ? "Cancelled" : "Confirmed"}`, 150, y + 6.5);

    y += 10;

    // 3. Journey Details Section
    y += 10;
    pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text("JOURNEY DETAILS", 15, y);

    y += 4;
    pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    pdf.line(15, y, 195, y);

    y += 6;
    pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    
    // Boarding From details
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9.5);
    pdf.text("Boarding From:", 15, y);
    pdf.setFont("helvetica", "normal");
    pdf.text(booking.from, 45, y);

    pdf.setFont("helvetica", "bold");
    pdf.text("Departure Time:", 15, y + 6);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${booking.departure} on ${travelDate}`, 45, y + 6);

    pdf.setFont("helvetica", "bold");
    pdf.text("Boarding Point:", 15, y + 12);
    pdf.setFont("helvetica", "normal");
    pdf.text(booking.boardingPoint, 45, y + 12);

    // Dropping To details
    pdf.setFont("helvetica", "bold");
    pdf.text("Dropping To:", 110, y);
    pdf.setFont("helvetica", "normal");
    pdf.text(booking.to, 140, y);

    pdf.setFont("helvetica", "bold");
    pdf.text("Arrival Time:", 110, y + 6);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${booking.arrival} on ${travelDate}`, 140, y + 6);

    pdf.setFont("helvetica", "bold");
    pdf.text("Dropping Point:", 110, y + 12);
    pdf.setFont("helvetica", "normal");
    pdf.text(booking.droppingPoint || `${booking.to} Swargate`, 140, y + 12);

    y += 20;

    // 4. Passenger Details Section
    y += 8;
    pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text("PASSENGER & SEAT DETAILS", 15, y);

    y += 4;
    pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    pdf.line(15, y, 195, y);

    y += 4;
    // Draw Table Header
    pdf.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
    pdf.rect(15, y, 180, 8, "F");
    pdf.rect(15, y, 180, 8, "D");

    pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    pdf.text("No.", 20, y + 5.5);
    pdf.text("Passenger Name", 40, y + 5.5);
    pdf.text("Seat Number", 110, y + 5.5);
    pdf.text("Ticket ID (PNR)", 150, y + 5.5);

    y += 8;

    // Draw Table Rows
    pdf.setFont("helvetica", "normal");
    booking.passengers.forEach((passenger, index) => {
      pdf.rect(15, y, 180, 9, "D");
      pdf.text((index + 1).toString(), 20, y + 6);
      pdf.setFont("helvetica", "bold");
      pdf.text(passenger.name, 40, y + 6);
      pdf.setFont("helvetica", "normal");
      pdf.text(passenger.seat, 110, y + 6);
      pdf.text(booking.pnr, 150, y + 6);
      y += 9;
    });

    y += 5;

    // 5. Payment details panel
    pdf.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
    pdf.rect(15, y, 180, 16, "F");
    pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    pdf.rect(15, y, 180, 16, "D");

    pdf.setFillColor(brandRed[0], brandRed[1], brandRed[2]);
    pdf.rect(20, y + 3.5, 9, 9, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.text("Rs", 21.5, y + 9.5);

    pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.text("TOTAL PAID AMOUNT", 33, y + 6.5);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    
    const totalText = isCancelled && booking.refundAmount
      ? formatINR(booking.refundAmount)
      : formatINR(booking.totalAmount);
    pdf.text(totalText, 33, y + 12);

    pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(isCancelled ? "(Refund Amount processed)" : "*Includes all service charges and GST", 190, y + 9.5, { align: "right" });

    y += 16;

    // 6. Barcode representation
    y += 8;
    pdf.setDrawColor(0, 0, 0);
    pdf.setFillColor(0, 0, 0);
    const barcodeX = (210 - 80) / 2; // center barcode
    pdf.rect(barcodeX, y, 80, 8, "F");
    pdf.setFillColor(255, 255, 255);
    const patternStr = "101001101101011001011010010110011011010110010110100101100110110101100101101001";
    for (let index = 0; index < patternStr.length; index++) {
      if (patternStr[index] === "0") {
        pdf.rect(barcodeX + (index * (80 / patternStr.length)), y, (80 / patternStr.length), 8, "F");
      }
    }
    pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text(booking.pnr, 105, y + 12, { align: "center" });

    y += 16;

    // 7. Guidelines & Instructions
    y += 4;
    pdf.setTextColor(brandRed[0], brandRed[1], brandRed[2]);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text("IMPORTANT INSTRUCTIONS", 15, y);

    y += 4;
    pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    pdf.line(15, y, 195, y);

    y += 5;
    pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.text("1. Please reach the boarding point 30 minutes before departure.", 15, y);
    pdf.text("2. Carry a valid ID proof (Aadhaar/Driving License/Voter ID) during travel.", 15, y + 4);
    pdf.text("3. Ticket once booked cannot be cancelled or refunded within 24 hours of journey.", 15, y + 8);

    pdf.save(`ticket-${pnr}.pdf`);
  };

  const handleDownloadPDF = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await generateVectorPDF();
    } catch (error) {
      console.error("PDF generation failed:", error);
      alert("Note: PDF file generation failed due to style compatibility issues. We are falling back to the browser print dialog. Please choose 'Save as PDF' to save your ticket.");
      window.print();
    } finally {
      setIsDownloading(false);
    }
  };

  const cancelMutation = useMutation({
    mutationFn: () => cancelBooking(pnr),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["booking", pnr] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (err: any) => {
      alert(err.message || "Failed to cancel booking");
    }
  });

  const handleCancel = () => {
    if (confirm("Are you sure you want to cancel this booking? You will receive an 80% refund.")) {
      cancelMutation.mutate();
    }
  };

  const loaded = !isLoading;

  if (loaded && !booking) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SiteHeader />
        <div className="mx-auto max-w-md p-12 text-center my-auto">
          <XCircle className="mx-auto h-16 w-16 text-destructive mb-4" />
          <h1 className="font-display text-2xl font-bold">Booking not found</h1>
          <p className="mt-2 text-muted-foreground">We couldn't find a booking with PNR <b>{pnr}</b>.</p>
          <Button asChild className="mt-6"><Link to="/">Back home</Link></Button>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
        </div>
      </div>
    );
  }

  const travelDate = new Date(booking.date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  // Calculate generic booking date (usually 2 days prior to travel for demo)
  const bookingDate = new Date(new Date(booking.date).getTime() - 2 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  const isCancelled = booking.status === "CANCELLED";

  return (
    <div className="min-h-screen bg-[#f3f4f6] pb-16">
      {/* Hide Header on print */}
      <div className="no-print">
        <SiteHeader />
      </div>

      <div className="mx-auto max-w-xl px-4 py-8">
        {/* Status Alert Banner */}
        <div className="no-print mb-6 text-center">
          <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${isCancelled ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success"}`}>
            {isCancelled ? <XCircle className="h-8 w-8" /> : <CheckCircle2 className="h-8 w-8" />}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold">
            {isCancelled ? "Booking Cancelled" : "Booking Confirmed!"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
            {isCancelled 
              ? "Your booking has been cancelled and your 80% refund is being processed." 
              : `We've sent your bus ticket details to ${booking.contactEmail}.`}
          </p>
        </div>

        {/* Dynamic Action Buttons */}
        <div className="no-print mb-6 flex flex-col sm:flex-row justify-between gap-3 font-medium">
          <Button 
            variant="outline" 
            onClick={handleDownloadPDF} 
            disabled={isDownloading} 
            className="flex-1 gap-2 cursor-pointer bg-white w-full sm:w-auto"
          >
            {isDownloading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isDownloading ? "Generating..." : (isCancelled ? "Download Invoice" : "Download Ticket")}
          </Button>
          {!isCancelled && (
            <Button variant="destructive" onClick={handleCancel} disabled={cancelMutation.isPending} className="flex-1 gap-2 cursor-pointer w-full sm:w-auto">
              Cancel Booking
            </Button>
          )}
          <Button asChild className="flex-1 bg-primary text-primary-foreground cursor-pointer w-full sm:w-auto">
            <Link to="/">Book Another</Link>
          </Button>
        </div>

        {/* Pixel Perfect RedBus Style Ticket Card */}
        <article id="bus-ticket-invoice" className="print-card relative overflow-hidden bg-white border border-gray-300 rounded-lg shadow-md font-sans text-gray-800">
          
          {/* Header Banner - Solid Red */}
          <div className="bg-[#d84e55] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-full flex items-center justify-center shrink-0">
                <Bus className="h-5 w-5 sm:h-6 sm:w-6 text-[#d84e55]" />
              </div>
              <div>
                <h2 className="text-base sm:text-xl font-bold tracking-wide uppercase truncate max-w-[200px] sm:max-w-none">{booking.operatorName}</h2>
                <p className="text-[11px] sm:text-xs opacity-90">{booking.busType}</p>
              </div>
            </div>
            <div className="text-left sm:text-right border-t border-white/20 pt-2 sm:border-0 sm:pt-0">
              <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest opacity-80">e-Ticket</div>
              <div className="text-base sm:text-lg font-extrabold">{isCancelled ? "CANCELLED" : "CONFIRMED"}</div>
            </div>
          </div>

          {/* Ticket Key Info Bar */}
          <div className="bg-gray-100 px-4 sm:px-6 py-3 border-b border-gray-200 flex flex-col sm:flex-row justify-between gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-semibold text-gray-600">
            <div>PNR: <span className="font-mono text-gray-900 font-bold ml-1">{booking.pnr}</span></div>
            <div>Booking Date: <span className="text-gray-900 font-bold ml-1">{bookingDate}</span></div>
            <div>Status: <span className={`font-bold ml-1 ${isCancelled ? 'text-red-600' : 'text-green-600'}`}>{isCancelled ? "Cancelled" : "Confirmed"}</span></div>
          </div>

          {/* Route Section */}
          <div className="p-4 sm:p-6 border-b border-gray-200">
            <div className="flex items-center justify-between gap-2">
              {/* Departure Info */}
              <div className="w-[45%] min-w-0">
                <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-gray-400 mb-0.5">Boarding From</div>
                <div className="text-sm sm:text-lg font-extrabold text-gray-900 truncate">{booking.from}</div>
                <div className="text-xs sm:text-sm font-bold text-[#d84e55] mt-1">{booking.departure}</div>
                <div className="text-[10px] sm:text-xs text-gray-500 mt-0.5">{travelDate}</div>
                <div className="text-[10px] sm:text-[11px] text-gray-500 mt-2 font-medium bg-gray-50 p-1.5 sm:p-2 rounded border border-gray-100 truncate" title={booking.boardingPoint}>
                  <span className="font-semibold text-gray-700">Point:</span> {booking.boardingPoint}
                </div>
              </div>

              {/* Arrow / Bus Graphic */}
              <div className="flex-1 flex flex-col items-center px-1 sm:px-4 shrink-0">
                <div className="w-full flex items-center justify-between gap-1 text-gray-300">
                  <div className="h-1 w-1 rounded-full bg-[#d84e55]" />
                  <div className="flex-1 border-t border-dashed border-gray-300" />
                  <Bus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400 shrink-0" />
                  <div className="flex-1 border-t border-dashed border-gray-300" />
                  <ArrowRight className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[#d84e55] shrink-0" />
                </div>
                <div className="text-[8px] sm:text-[10px] text-gray-400 font-medium mt-1">
                  8h 00m
                </div>
              </div>

              {/* Arrival Info */}
              <div className="w-[45%] text-right min-w-0 font-sans">
                <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-gray-400 mb-0.5">Dropping To</div>
                <div className="text-sm sm:text-lg font-extrabold text-gray-900 truncate">{booking.to}</div>
                <div className="text-xs sm:text-sm font-bold text-[#d84e55] mt-1">{booking.arrival}</div>
                <div className="text-[10px] sm:text-xs text-gray-500 mt-0.5">{travelDate}</div>
                <div className="text-[10px] sm:text-[11px] text-gray-500 mt-2 font-medium text-left bg-gray-50 p-1.5 sm:p-2 rounded border border-gray-100 truncate" title={booking.droppingPoint || `${booking.to} Swargate`}>
                  <span className="font-semibold text-gray-700">Point:</span> {booking.droppingPoint || `${booking.to} Swargate`}
                </div>
              </div>
            </div>
          </div>

          {/* Passenger & Ticket Details Table */}
          <div className="p-4 sm:p-6 border-b border-gray-200">
            <h3 className="text-[10px] sm:text-xs uppercase font-extrabold tracking-wider text-gray-400 mb-3">Passenger & Seat Details</h3>
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-[11px] sm:text-xs border-collapse min-w-[420px] sm:min-w-0">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 uppercase text-[9px] sm:text-[10px] font-bold border-b border-gray-200">
                    <th className="py-2.5 px-3">No.</th>
                    <th className="py-2.5 px-3">Passenger Name</th>
                    <th className="py-2.5 px-3">Seat Number</th>
                    <th className="py-2.5 px-3">Ticket ID (PNR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {booking.passengers.map((passenger, index) => (
                    <tr key={index} className="text-gray-700 font-medium">
                      <td className="py-3 px-3">{index + 1}</td>
                      <td className="py-3 px-3 font-semibold text-gray-900">{passenger.name}</td>
                      <td className="py-3 px-3 font-mono font-bold text-gray-900">{passenger.seat}</td>
                      <td className="py-3 px-3 font-mono text-gray-600">{booking.pnr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Contact Details Panel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 p-4 sm:p-6 border-b border-gray-200 bg-gray-50/50">
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-gray-400 mb-1">Customer Contact</div>
              <div className="text-[11px] sm:text-xs text-gray-800 font-semibold truncate">{booking.contactEmail}</div>
              <div className="text-[11px] sm:text-xs text-gray-800 font-semibold mt-0.5">{booking.contactPhone}</div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-gray-400 mb-1">Transaction Info</div>
              <div className="text-[11px] sm:text-xs text-gray-800 font-semibold">Payment Status: <span className="text-green-600 font-bold">Paid</span></div>
              <div className="text-[11px] sm:text-xs text-gray-800 font-semibold mt-0.5">Mode: Net Banking/Card</div>
            </div>
          </div>

          {/* Payment breakdown */}
          <div className="p-4 sm:p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gray-50 p-4 rounded-lg border border-gray-200 gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d84e55] text-white font-bold text-lg shrink-0">
                  ₹
                </div>
                <div>
                  <div className="text-[9px] sm:text-[10px] uppercase font-bold text-gray-400">Total Paid Amount</div>
                  <div className="text-xl sm:text-2xl font-black text-gray-900">
                    {isCancelled && booking.refundAmount
                      ? formatINR(booking.refundAmount)
                      : formatINR(booking.totalAmount)}
                  </div>
                </div>
              </div>
              <div className="text-left sm:text-right text-[9px] sm:text-[10px] text-gray-500 font-medium">
                {isCancelled ? "(Refund Amount processed)" : "*Includes service charges and GST"}
              </div>
            </div>
          </div>

          {/* Barcode SVG */}
          <div className="p-4 sm:p-6 bg-white flex flex-col items-center justify-center border-b border-gray-200">
            <BarcodeSVG value={booking.pnr} />
            <div className="text-[9px] text-gray-400 mt-2 font-mono uppercase tracking-widest text-center">Scan barcode at the boarding point for instant verification</div>
          </div>

          {/* Footer Guidelines */}
          <div className="p-4 sm:p-6 bg-gray-50 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
            <div className="w-full sm:w-[60%] sm:border-r border-gray-200 sm:pr-4">
              <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-[#d84e55] mb-2">
                <Info className="h-3.5 w-3.5" /> Important Instructions
              </div>
              <ul className="text-[9px] sm:text-[10px] text-gray-500 space-y-1.5 list-disc pl-4 leading-normal font-medium">
                <li>Please reach the boarding point 30 minutes before departure.</li>
                <li>Carry a valid ID proof during travel.</li>
                <li>Ticket once booked cannot be cancelled or refunded within 24 hours of journey.</li>
              </ul>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d84e55]/15 text-[#d84e55] shrink-0">
                <Headphones className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-gray-400">Need Help?</div>
                <div className="text-xs sm:text-sm font-bold text-gray-900 mt-0.5">+91 98765 43210</div>
                <div className="text-[9px] sm:text-[10px] text-gray-500 mt-0.5">support@routehop.in</div>
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* Embedded print stylesheets */}
      <style>{`
        @media print {
          /* Remove browser headers, footers, page URLs and custom margins */
          @page {
            size: A4 portrait;
            margin: 0;
          }

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            width: 210mm !important;
            height: 297mm !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Hide everything except the invoice container */
          body * {
            visibility: hidden !important;
          }

          #bus-ticket-invoice,
          #bus-ticket-invoice * {
            visibility: visible !important;
          }

          /* Position the ticket container to center it perfectly on the A4 page */
          #bus-ticket-invoice {
            position: absolute !important;
            left: 50% !important;
            top: 50% !important;
            transform: translate(-50%, -50%) !important;
            width: 180mm !important; /* Safe margins inside A4 width (210mm) */
            max-height: 270mm !important; /* Safe margins inside A4 height (297mm) */
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            border: 1px solid #e5e7eb !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>
    </div>
  );
}
