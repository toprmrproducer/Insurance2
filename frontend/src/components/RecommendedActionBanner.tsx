import { AlertCircle, Calendar, PhoneOff, PhoneForwarded, CheckCircle2 } from "lucide-react";

export function RecommendedActionBanner({ action }: { action: string }) {
    const config: Record<string, { icon: any, label: string, classes: string }> = {
        agent_callback: { icon: Calendar, label: "Agent Callback Recommended", classes: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20" },
        follow_up: { icon: AlertCircle, label: "Follow Up Required", classes: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" },
        close: { icon: CheckCircle2, label: "Ready to Close", classes: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
        dnc: { icon: PhoneOff, label: "Added to DNC List", classes: "bg-red-500/10 text-red-500 border-red-500/20" },
        transfer: { icon: PhoneForwarded, label: "Requires Transfer", classes: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
        no_action: { icon: CheckCircle2, label: "No Action Needed", classes: "bg-gray-500/10 text-gray-400 border-gray-500/20" },
    };

    const current = config[action] || { icon: AlertCircle, label: action, classes: "bg-gray-500/10 text-gray-400 border-gray-500/20" };
    const Icon = current.icon;

    return (
        <div className={`flex items-center gap-2 p-3 rounded-lg border ${current.classes} my-3 font-medium text-sm`}>
            <Icon className="w-5 h-5" />
            <span>{current.label}</span>
        </div>
    );
}
