import {
  Ban,
  Calculator,
  CircleCheck,
  Clock,
  CreditCard,
  EyeOff,
  FlaskConical,
  ReceiptText,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import type { Logo } from "@/components/framework-logo";

export const steps = [
  {
    icon: ReceiptText,
    title: "Create a checkout",
    text: "Your server asks for a payment and learns where to send the customer.",
  },
  {
    icon: CreditCard,
    title: "Customer pays",
    text: "On the provider's own page. Card details never reach your server.",
  },
  {
    icon: Undo2,
    title: "They come back",
    text: "PaisaKit asks the provider what happened before trusting anything.",
  },
  {
    icon: CircleCheck,
    title: "You record it",
    text: "One clear status. Only paid means the order is paid.",
  },
];

export const features = [
  {
    icon: ShieldCheck,
    title: "Paid only after confirmation",
    text: "An order is never marked paid from what the browser says.",
  },
  {
    icon: Clock,
    title: "Unclear means pending",
    text: "A timeout is not a failure. The money may already have moved.",
  },
  {
    icon: Ban,
    title: "No automatic retries",
    text: "A charge or refund is sent once, so nobody is billed twice.",
  },
  {
    icon: EyeOff,
    title: "Secrets stay out of logs",
    text: "Keys, passwords, CNIC and mobile numbers are masked.",
  },
  {
    icon: Calculator,
    title: "Exact money",
    text: "Amounts are whole paisa, so nothing is ever rounded.",
  },
  {
    icon: FlaskConical,
    title: "A fake provider for tests",
    text: "Trigger success, decline, cancel or timeout on your own machine.",
  },
];

export const providers = [
  { name: "UBL", detail: "Hosted card checkout in PKR", status: "Available" },
  { name: "Easypaisa", detail: "Wallet payment, not yet sandbox tested", status: "Preview" },
  { name: "JazzCash", detail: "Hosted checkout and wallet", status: "Planned" },
];

export const frameworks: { name: string; detail: string; icon: Logo | null }[] = [
  { name: "Express", detail: "4 and 5", icon: "express" },
  { name: "Next.js", detail: "App Router", icon: "next" },
  { name: "NestJS", detail: "11 and 12", icon: "nest" },
  { name: "Modules", detail: "ESM and CommonJS", icon: null },
];
