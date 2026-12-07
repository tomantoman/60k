import Link from "next/link";
import { FeedbackTickets } from "@/components/feedback-tickets";

export default function TicketInbox() {
  return <><Link className="portal-text-link mb-3" href="/admin">← Админ самбар</Link><FeedbackTickets admin /></>;
}
