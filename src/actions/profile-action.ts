'use server';

import { createClient } from '@/configs/supabase/server';
import { revalidatePath } from 'next/cache';
import type { ActionResult } from '@/types/general';
import { createAdminClient } from '@/configs/supabase/admin';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getActionLocale } from '@/i18n/get-locale';
import { getDictionary } from '@/i18n/get-dictionary';

export async function updateProfile(values: { name: string }): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);
  
  if (!user) {
    return { success: false, error: dict.errors.unauthenticated };
  }

  const { error } = await supabase
    .from('profiles')
    .update({ 
      name: values.name, 
      updated_at: new Date().toISOString() 
    })
    .eq('id', user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/settings');
  return { success: true };
}

export async function uploadAvatar(formData: FormData): Promise<ActionResult<{ avatar_url: string }>> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);

  if (!user) {
    return { success: false, error: dict.errors.unauthenticated };
  }

  const file = formData.get('avatar') as File;
  if (!file) {
    return { success: false, error: dict.actions.profile.fileNotFound };
  }

  const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
  type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

  if (!ALLOWED_MIME_TYPES.includes(file.type as AllowedMimeType)) {
    return {
      success: false,
      error: dict.actions.profile.fileFormatNotSupported,
    };
  }

  if (file.size > 2 * 1024 * 1024) {
    return { success: false, error: dict.actions.profile.fileTooLarge };
  }

  const MIME_TO_EXT: Record<AllowedMimeType, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };

  const ext = MIME_TO_EXT[file.type as AllowedMimeType] || 'jpg';
  const path = `${user.id}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, file, {
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return { success: false, error: uploadError.message };
  }

  const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
  const avatarUrl = `${publicUrl}?t=${new Date().getTime()}`;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ 
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString() 
    })
    .eq('id', user.id);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  revalidatePath('/settings');
  return { success: true, data: { avatar_url: avatarUrl } };
}

export async function removeAvatar(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);

  if (!user) {
    return { success: false, error: dict.errors.unauthenticated };
  }

  const { data: files } = await supabase.storage.from('avatars').list(user.id);
  
  if (files && files.length > 0) {
    const pathsToDelete = files.map(f => `${user.id}/${f.name}`);
    await supabase.storage.from('avatars').remove(pathsToDelete);
  }

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ 
      avatar_url: null,
      updated_at: new Date().toISOString()
    })
    .eq('id', user.id);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  revalidatePath('/settings');
  return { success: true };
}

export async function changePassword(values: { currentPassword: string, newPassword: string }): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);
  
  if (!user || !user.email) {
    return { success: false, error: dict.errors.unauthenticated };
  }

  if (!values.currentPassword) {
    return { success: false, error: dict.actions.profile.currentPasswordRequired };
  }

  // Verifikasi password lama
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: values.currentPassword
  });

  if (verifyError) {
    return { success: false, error: dict.actions.profile.currentPasswordIncorrect };
  }

  const { error } = await supabase.auth.updateUser({
    password: values.newPassword
  });

  if (error) {
    return { success: false, error: error.message };
  }

  // Revoke other devices after a password change; keep the current device active.
  const cookieStore = await cookies();
  const currentDeviceId = cookieStore.get("device_id")?.value;
  let revokeQuery = supabase
    .from("user_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("revoked_at", null);

  if (currentDeviceId) {
    revokeQuery = revokeQuery.neq("device_id", currentDeviceId);
  }

  await revokeQuery;

  return { success: true, message: dict.actions.profile.passwordUpdated };
}

export async function deleteAccount(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);

  if (!user) {
    return { success: false, error: dict.errors.unauthenticated };
  }

  try {
    // 1. Hapus avatar storage jika ada
    const { data: files } = await supabase.storage.from('avatars').list(user.id);
    if (files && files.length > 0) {
      const pathsToDelete = files.map(f => `${user.id}/${f.name}`);
      await supabase.storage.from('avatars').remove(pathsToDelete);
    }

    // 2. Hapus dari Auth menggunakan Admin API
    // Hal ini akan memicu penghapusan CASCADE otomatis di semua tabel (profiles, transaksi, dll)
    const adminAuth = createAdminClient();
    const { error: deleteError } = await adminAuth.auth.admin.deleteUser(user.id);

    if (deleteError) {
      return { success: false, error: dict.actions.profile.deleteAccountFailed };
    }

    // 3. Clear auth session/cookies secara manual
    // Karena kita tidak bisa memanggil supabase.auth.signOut() pada user yang sudah dihapus dengan baik,
    // kita hapus cookie device_id dan biarkan request dihentikan oleh redirect
    const cookieStore = await cookies();
    cookieStore.delete("device_id");
    cookieStore.delete("last_ping");

  } catch {
    return { success: false, error: dict.actions.profile.systemError };
  }

  // 4. Redirect out
  redirect('/login?message=account-deleted');
}
