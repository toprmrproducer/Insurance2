import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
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

        // 2. Check if the user already exists in auth
        const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
        let user = existingUsers?.users.find(u => u.email === email);

        if (user) {
            // Force confirm their email if they already exist
            await supabaseAdmin.auth.admin.updateUserById(user.id, { email_confirm: true, password });
        } else {
            // Create new user and auto-confirm
            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                user_metadata: { full_name: fullName }
            });
            if (authError || !authData.user) {
                await supabaseAdmin.from('agencies').delete().eq('id', agency.id);
                throw authError || new Error('User creation failed');
            }
            user = authData.user;
        }

        // 3. Create the Profile linking User to Agency
        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .insert({
                id: user.id,
                agency_id: agency.id,
                full_name: fullName,
                role: 'admin'
            });

        if (profileError) {
            await supabaseAdmin.from('agencies').delete().eq('id', agency.id);
            throw profileError;
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('Registration Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
