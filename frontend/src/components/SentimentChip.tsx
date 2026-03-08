import { Badge } from "@/components/ui/badge";
import { Smile, Meh, Frown } from "lucide-react";

export function SentimentChip({ sentiment }: { sentiment: string }) {
    if (sentiment === 'positive') {
        return (
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-none font-medium gap-1">
                <Smile className="w-3 h-3" /> Positive
            </Badge>
        );
    }
    if (sentiment === 'negative') {
        return (
            <Badge variant="outline" className="bg-red-500/10 text-red-500 border-none font-medium gap-1">
                <Frown className="w-3 h-3" /> Negative
            </Badge>
        );
    }
    return (
        <Badge variant="outline" className="bg-gray-500/10 text-gray-500 border-none font-medium gap-1">
            <Meh className="w-3 h-3" /> Neutral
        </Badge>
    );
}
