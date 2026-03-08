"use client"
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const supabase = createClient();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            setError(error.message);
            setLoading(false);
        } else {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] relative inset-0">

            <div className="z-10 w-full max-w-md p-10 rounded-3xl bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="flex flex-col items-center mb-10">
                    <div className="bg-[#e8f5e9] p-3 rounded-2xl mb-4">
                        <ShieldCheck className="w-10 h-10 text-[#1b5e20]" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Sign in to Raj's CRM</h1>
                    <p className="text-gray-500 text-sm mt-2">Manage your insurance leads & calls</p>
                </div>

                {error && <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium text-center">{error}</div>}

                <form onSubmit={handleLogin} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email validation</label>
                        <input
                            type="email"
                            placeholder="agent@example.com"
                            value={email} onChange={e => setEmail(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1b5e20] focus:ring-1 focus:ring-[#1b5e20] transition-all"
                            required
                        />
                    </div>
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-sm font-semibold text-gray-700">Password</label>
                            <Link href="/forgot-password" className="text-sm font-medium text-[#1b5e20] hover:underline">Forgot Password?</Link>
                        </div>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password} onChange={e => setPassword(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1b5e20] focus:ring-1 focus:ring-[#1b5e20] transition-all"
                            required
                        />
                    </div>
                    <button
                        disabled={loading}
                        className="w-full mt-2 bg-[#1b5e20] hover:bg-[#14532d] shadow-md shadow-[#1b5e20]/20 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50"
                    >
                        {loading ? "Signing In..." : "Sign In"}
                    </button>

                    <p className="text-center text-sm text-gray-500 pt-2">
                        Don't have an account? <Link href="/signup" className="text-[#1b5e20] font-semibold hover:underline">Sign Up</Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
