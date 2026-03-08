"use client"
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [agencyName, setAgencyName] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const supabase = createClient();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        // Call our custom register endpoint to create agency + user + profile
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, fullName, agencyName })
        });

        const data = await res.json();

        if (!res.ok) {
            setError(data.error || 'Failed to sign up');
            setLoading(false);
            return;
        }

        // Auto-login the user after successful creation
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });

        if (loginError) {
            setError(loginError.message);
            setLoading(false);
        } else {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] relative inset-0 py-12">
            <div className="z-10 w-full max-w-md p-10 rounded-3xl bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="flex flex-col items-center mb-10">
                    <div className="bg-[#e8f5e9] p-3 rounded-2xl mb-4">
                        <ShieldCheck className="w-10 h-10 text-[#1b5e20]" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Create an Account</h1>
                    <p className="text-gray-500 text-sm mt-2">Get started with Raj's CRM</p>
                </div>

                {error && <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium text-center">{error}</div>}

                <form onSubmit={handleSignup} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Agency Name</label>
                        <input
                            type="text"
                            placeholder="Acme Insurance"
                            value={agencyName} onChange={e => setAgencyName(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1b5e20] focus:ring-1 focus:ring-[#1b5e20] transition-all"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
                        <input
                            type="text"
                            placeholder="John Doe"
                            value={fullName} onChange={e => setFullName(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1b5e20] focus:ring-1 focus:ring-[#1b5e20] transition-all"
                        />
                    </div>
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
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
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
                        {loading ? "Creating Account..." : "Sign Up"}
                    </button>

                    <p className="text-center text-sm text-gray-500 mt-4">
                        Already have an account? <Link href="/login" className="text-[#1b5e20] font-semibold hover:underline">Sign In</Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
