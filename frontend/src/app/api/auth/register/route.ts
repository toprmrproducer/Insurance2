import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
    // Use the admin service key to bypass RLS and auto-confirm emails
    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!
    );

    try {
        const { email, password, fullName, agencyName } = await req.json();

        if (!email || !password || !agencyName) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // 1. Create the Agency First
        const { data: agency, error: agencyError } = await supabaseAdmin
            .from('agencies')
            .insert({ name: agencyName })
            .select()
            .single();

        if (agencyError) throw agencyError;

        // 2. Create the User via Admin Auth API
        // This circumvents the "Email not confirmed" rule by forcing email_confirm to true
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { full_name: fullName }
        });

        if (authError || !authData.user) {
            // Rollback agency creation if user fails
            await supabaseAdmin.from('agencies').delete().eq('id', agency.id);
            throw authError || new Error('User creation failed');
        }

        // 3. Create the Profile linking User to Agency
        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .insert({
                id: authData.user.id,
                agency_id: agency.id,
                full_name: fullName,
                role: 'admin' // The registrant is the admin of their own newly created agency
            });

        if (profileError) {
            // Rollback the user auth account and agency if this fails
            await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
            await supabaseAdmin.from('agencies').delete().eq('id', agency.id);
            throw profileError;
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('Registration Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
