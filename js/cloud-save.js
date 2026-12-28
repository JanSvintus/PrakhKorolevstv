
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://ytxgljyvynkvlfsnmfka.supabase.co";

const SUPABASE_KEY = "sb_publishable_viIM7S1C2QuSTitLSltavg_ps1HFdLP";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

export async function loadGameSave() {
    const { data: userData, error: userError } =
        await supabase.auth.getUser();

    if (userError) throw userError;

    if (!userData.user) return null;

    const { data, error } = await supabase
        .from("game_saves")
        .select("save_data, updated_at")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (error) throw error;

    return data?.save_data || null;
}

export async function saveGame(saveData) {
    const { data: userData, error: userError } =
        await supabase.auth.getUser();

    if (userError) throw userError;

    if (!userData.user) return false;

    const { error } = await supabase
        .from("game_saves")
        .upsert({
            user_id: userData.user.id,
            save_data: saveData,
            updated_at: new Date().toISOString()
        }, {
            onConflict: "user_id"
        });

    if (error) throw error;

    return true;
}
