
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
 "Access-Control-Allow-Headers":
  "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed." }, 405);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!serviceKey) {
      return json({
        error: "Server configuration is incomplete.",
      }, 500);
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized." }, 401);
    }

    // Verify the person making the request.
    const userClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return json({ error: "Invalid session." }, 401);
    }

    // Verify the caller's database role.
    const { data: adminProfile, error: roleError } =
      await userClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (
      roleError ||
      !["admin", "super_admin"].includes(adminProfile?.role)
    ) {
      return json({
        error: "Only administrators can create teacher accounts.",
      }, 403);
    }

    const body = await req.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.temporaryPassword === "string"
        ? body.temporaryPassword
        : "";

    if (!name || !email || !password) {
      return json({
        error: "Name, email, and temporary password are required.",
      }, 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Invalid email address." }, 400);
    }

    if (password.length < 12) {
      return json({
        error: "Temporary password must be at least 12 characters.",
      }, 400);
    }

    // Privileged client stays on the server only.
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Create the teacher's authentication account.
    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: name,
        },
      });

    if (createError || !created.user) {
      return json({
        error: createError?.message || "Unable to create account.",
      }, 400);
    }

    const teacherId = created.user.id;

    // Create or update the corresponding profile.
    const { error: profileError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: teacherId,
          full_name: name,
          role: "teacher",
        },
        { onConflict: "id" }
      );

    if (profileError) {
      // Roll back the Auth account if profile creation fails.
      await adminClient.auth.admin.deleteUser(teacherId);

      return json({
        error: "Profile creation failed: " + profileError.message,
      }, 500);
    }

    return json({
      success: true,
      message: "Teacher account created successfully.",
      teacher: {
        id: teacherId,
        full_name: name,
        email,
        role: "teacher",
      },
    });

  } catch (error) {
    console.error("Create teacher error:", error);

    return json({
      error: "An unexpected server error occurred.",
    }, 500);
  }
});
