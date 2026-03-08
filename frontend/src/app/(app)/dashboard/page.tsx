import { Users, PhoneCall, CalendarCheck, BarChart2, ArrowUpRight } from "lucide-react";

export default function DashboardPage() {
    const stats = [
        { label: "Total Active Leads", value: "24", icon: Users, trend: "Increased from last month", isPrimary: true },
        { label: "Ended Calls", value: "10", icon: PhoneCall, trend: "Increased from last month", isPrimary: false },
        { label: "Running Campaigns", value: "12", icon: BarChart2, trend: "Increased from last month", isPrimary: false },
        { label: "Pending Appointments", value: "2", icon: CalendarCheck, trend: "On Discuss", isPrimary: false }
    ];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-1">Dashboard</h1>
                    <p className="text-gray-500">Plan, prioritize, and accomplish your tasks with ease.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="bg-[#1b5e20] text-white px-4 py-2 rounded-full font-medium shadow-sm hover:bg-[#14532d] transition-colors">
                        + Add Campaign
                    </button>
                    <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-full font-medium hover:bg-gray-50 transition-colors">
                        Import Data
                    </button>
                </div>
            </div>

            {/* KPI Cards aligned exactly like the picture */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map(stat => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.label} className={`p-6 rounded-3xl ${stat.isPrimary ? 'bg-[#1b5e20] text-white shadow-md' : 'bg-white border border-gray-100 text-gray-900 shadow-sm'} flex flex-col gap-4 relative overflow-hidden`}>

                            <div className="flex items-start justify-between">
                                <span className={`text-sm font-semibold ${stat.isPrimary ? 'text-green-50' : 'text-gray-900'}`}>{stat.label}</span>
                                <div className={`p-1.5 rounded-full ${stat.isPrimary ? 'bg-white text-[#1b5e20]' : 'border border-gray-200 text-gray-500'}`}>
                                    <ArrowUpRight className="w-4 h-4" />
                                </div>
                            </div>

                            <div>
                                <h3 className="text-5xl font-bold tracking-tight mt-1">{stat.value}</h3>
                            </div>

                            <div className="mt-auto pt-4 flex items-center gap-2">
                                {stat.isPrimary ? (
                                    <div className="bg-white/20 px-2 py-0.5 rounded text-xs font-semibold flex items-center gap-1">
                                        <ArrowUpRight className="w-3 h-3" /> 5%
                                    </div>
                                ) : (
                                    <div className="bg-[#e8f5e9] text-[#1b5e20] px-2 py-0.5 rounded text-xs font-semibold flex items-center gap-1">
                                        <ArrowUpRight className="w-3 h-3" /> 6%
                                    </div>
                                )}
                                <p className={`text-xs font-medium ${stat.isPrimary ? 'text-green-100' : 'text-gray-400'}`}>{stat.trend}</p>
                            </div>

                        </div>
                    )
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Placeholder for Analytics Chart */}
                <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-6">Call Analytics</h2>
                    <div className="h-64 flex items-end gap-4 justify-between pt-8 pb-2 border-b border-gray-100">
                        {/* Dummy bars mimicking the UI */}
                        <div className="w-1/6 bg-[repeating-linear-gradient(45deg,transparent,transparent_2px,#e5e7eb_2px,#e5e7eb_4px)] rounded-t-full h-3/5"></div>
                        <div className="w-1/6 bg-[#388e3c] rounded-t-full h-4/5"></div>
                        <div className="w-1/6 bg-[#66bb6a] rounded-t-full h-3/4 relative">
                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-white border border-gray-100 text-gray-800 text-xs font-bold py-1 px-2 rounded-lg shadow-sm">74%</div>
                        </div>
                        <div className="w-1/6 bg-[#1b5e20] rounded-t-full h-full"></div>
                        <div className="w-1/6 bg-[repeating-linear-gradient(45deg,transparent,transparent_2px,#e5e7eb_2px,#e5e7eb_4px)] rounded-t-full h-2/3"></div>
                        <div className="w-1/6 bg-[repeating-linear-gradient(45deg,transparent,transparent_2px,#e5e7eb_2px,#e5e7eb_4px)] rounded-t-full h-1/2"></div>
                    </div>
                    <div className="flex justify-between mt-2 text-gray-400 font-medium text-sm px-4">
                        <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
                    </div>
                </div>

                {/* Reminders / Next Action */}
                <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Reminders</h2>
                    <div className="bg-white border-2 border-dashed border-[#81c784] rounded-2xl p-5 flex-1 flex flex-col justify-center">
                        <h3 className="text-2xl font-bold text-[#1b5e20] leading-tight mb-2">Meeting with<br />Arc Company</h3>
                        <p className="text-gray-500 text-sm font-medium mb-6">Time : 02.00 pm - 04.00 pm</p>
                        <button className="w-full bg-[#1b5e20] text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-[#14532d] transition-colors">
                            <PhoneCall className="w-4 h-4" /> Start Meeting
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}
