import { Badge } from "@/components/ui/badge";

const statusConfig: Record<string, { label: string; colorClass: string }> = {
    new: { label: "New", colorClass: "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20" },
    called: { label: "Called", colorClass: "bg-gray-500/10 text-gray-500 hover:bg-gray-500/20" },
    callback_scheduled: { label: "Callback", colorClass: "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20" },
    appointment_booked: { label: "Booked", colorClass: "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20" },
    not_interested: { label: "Not Interested", colorClass: "bg-red-500/10 text-red-500 hover:bg-red-500/20" },
    dnc: { label: "Do Not Call", colorClass: "bg-red-900/10 text-red-500 border border-red-500/20 hover:bg-red-900/20" },
    transferred: { label: "Transferred", colorClass: "bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20" },
    ineligible: { label: "Ineligible", colorClass: "bg-gray-700/10 text-gray-400 hover:bg-gray-700/20" },
};

export function LeadStatusBadge({ status }: { status: string }) {
    const config = statusConfig[status] || { label: status, colorClass: "bg-gray-500/10 text-gray-500" };
    return (
        <Badge variant="outline" className={`border-none font-medium ${config.colorClass}`}>
            {config.label}
        </Badge>
    );
}
