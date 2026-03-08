"use client"
import { useState } from "react";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const supabase = createClient();

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        // We send them to the callback, which exchanges the code and forwards them to /reset-password
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });

        if (error) {
            setError(error.message);
        } else {
            setMessage("Password reset link sent! Check your email inbox.");
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] relative inset-0">
            <div className="z-10 w-full max-w-md p-10 rounded-3xl bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">

                <Link href="/login" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6 font-medium transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Back to Login
                </Link>

                <div className="flex flex-col items-center mb-8">
                    <div className="bg-[#e8f5e9] p-3 rounded-2xl mb-4">
                        <ShieldCheck className="w-10 h-10 text-[#1b5e20]" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Forgot Password?</h1>
                    <p className="text-gray-500 text-sm mt-2 text-center">Enter your email and we'll send a link to reset your password.</p>
                </div>

                {error && <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium text-center">{error}</div>}
                {message && <div className="mb-6 p-4 bg-green-50 border border-green-100 text-[#1b5e20] rounded-xl text-sm font-medium text-center">{message}</div>}

                <form onSubmit={handleReset} className="space-y-5">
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

                    <button
                        disabled={loading}
                        className="w-full mt-2 bg-[#1b5e20] hover:bg-[#14532d] shadow-md shadow-[#1b5e20]/20 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50"
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>
            </div>
        </div>
    );
}
