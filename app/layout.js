import { Inter, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { CartProvider } from "@/context/CartProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata = {
  title: {
    default: "Saffron Table — Delicious Food, Exceptional Experiences",
    template: "%s · Saffron Table",
  },
  description:
    "Modern Indian kitchen and grill in San Francisco. Order online, reserve a table, and follow every dish from our wood-fired kitchen.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{ duration: 4000 }}
        />
      </body>
    </html>
  );
}
