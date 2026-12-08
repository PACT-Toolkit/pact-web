import * as yup from 'yup';

export const profileFormSchema = yup.object({
  displayName: yup
    .string()
    .trim()
    .max(128, 'Display name must be at most 128 characters')
    .defined(),
  avatarUrl: yup
    .string()
    .trim()
    .test('absolute-url', 'Avatar URL must start with https://', (v) => {
      if (!v) return true;

      return /^https:\/\//i.test(v);
    })
    .max(2048, 'Avatar URL is too long')
    .defined(),
  locale: yup
    .string()
    .trim()
    .max(35, 'Locale must be a BCP 47 tag (e.g. en-US)')
    .defined(),
  timezone: yup
    .string()
    .trim()
    .max(64, 'Timezone must be an IANA name (e.g. Europe/Copenhagen)')
    .defined(),
  bio: yup
    .string()
    .trim()
    .max(2000, 'Bio must be at most 2000 characters')
    .defined(),
});

export type ProfileFormData = yup.InferType<typeof profileFormSchema>;

export const PROFILE_FIELD_TO_MASK: Record<keyof ProfileFormData, string> = {
  displayName: 'display_name',
  avatarUrl: 'avatar_url',
  locale: 'locale',
  timezone: 'timezone',
  bio: 'bio',
};
