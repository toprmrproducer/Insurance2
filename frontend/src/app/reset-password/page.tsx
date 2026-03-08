"use client"
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function ResetPasswordPage() {
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const supabase = createClient();

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        // The user has already exchanged the code and has an active session now
        const { error } = await supabase.auth.updateUser({ password });

        if (error) {
            setError(error.message);
        } else {
            setMessage("Password updated successfully!");
            setTimeout(() => {
                router.push("/dashboard");
                router.refresh();
            }, 2000);
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] relative inset-0">
            <div className="z-10 w-full max-w-md p-10 rounded-3xl bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">

                <div className="flex flex-col items-center mb-8">
                    <div className="bg-[#e8f5e9] p-3 rounded-2xl mb-4">
                        <ShieldCheck className="w-10 h-10 text-[#1b5e20]" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Set New Password</h1>
                    <p className="text-gray-500 text-sm mt-2 text-center">Type in your new secure password below to regain access.</p>
                </div>

                {error && <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium text-center">{error}</div>}
                {message && <div className="mb-6 p-4 bg-green-50 border border-green-100 text-[#1b5e20] rounded-xl text-sm font-medium text-center">{message}</div>}

                <form onSubmit={handleUpdate} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">New Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password} onChange={e => setPassword(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1b5e20] focus:ring-1 focus:ring-[#1b5e20] transition-all"
                            required
                            minLength={6}
                        />
                    </div>

                    <button
                        disabled={loading}
                        className="w-full mt-2 bg-[#1b5e20] hover:bg-[#14532d] shadow-md shadow-[#1b5e20]/20 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50"
                    >
                        {loading ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>
        </div>
    );
}
