export function CallTranscript({ transcript }: { transcript: string }) {
    if (!transcript) return <div className="text-sm text-muted-foreground italic">No transcript available</div>;

    const lines = transcript.split('\\n');

    return (
        <div className="flex flex-col gap-3 p-4 bg-black/20 rounded-lg max-h-64 overflow-y-auto w-full text-sm">
            {lines.map((line, i) => {
                const isAgent = line.startsWith('AGENT:');
                const content = line.replace(/^(AGENT|USER):\\s*/, '');
                if (!content) return null;

                return (
                    <div key={i} className={`flex ${isAgent ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-[85%] rounded-lg px-4 py-2 ${isAgent
                                ? 'bg-white/10 text-gray-200 rounded-tl-sm'
                                : 'bg-indigo-600 text-white rounded-tr-sm'
                            }`}>
                            {content}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
